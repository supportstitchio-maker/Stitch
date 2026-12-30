const PUBLIC_PROFILES_TABLE = 'public_profiles';
        const CONNECTION_REQUESTS_TABLE = 'connection_requests';

        let publicProfileSyncRetries = 0;
        let publicProfileSyncTimer = null;
        function schedulePublicProfileRetry(){
          if (publicProfileSyncTimer || publicProfileSyncRetries >= 8) return;
          publicProfileSyncRetries++;
          publicProfileSyncTimer = setTimeout(() => { publicProfileSyncTimer = null; syncPublicProfile(); }, Math.min(30000, 2500 * publicProfileSyncRetries));
        }
        window.addEventListener('online', () => { publicProfileSyncRetries = 0; syncPublicProfile(); });


        // Pulls the column name out of a "column doesn't exist" database error
        // (PostgREST PGRST204 or Postgres 42703).
        function missingColumnFromError(err){
          if (!err) return null;
          const msg = String(err.message || '') + ' ' + String(err.details || '');
          let m = msg.match(/Could not find the '([^']+)' column/i);
          if (m) return m[1];
          if (err.code === '42703' || /column .* does not exist/i.test(msg)) {
            m = msg.match(/column\s+(?:[\w]+\.)?"?([a-z_][\w]*)"?\s+(?:of relation .* )?does not exist/i);
            if (m) return m[1];
          }
          return null;
        }

        let publicProfileSyncInFlight = null;
        function syncPublicProfile(){
          // Collapse simultaneous calls into one so overlapping syncs never race each other.
          if (publicProfileSyncInFlight) return publicProfileSyncInFlight;
          publicProfileSyncInFlight = syncPublicProfileNow().finally(() => { publicProfileSyncInFlight = null; });
          return publicProfileSyncInFlight;
        }

        async function syncPublicProfileNow(){
          const sb = getSupabaseClient();
          if (!sb) return { ok: true };
          try {
            const user = await getCachedAuthUser();
            if (!user) { schedulePublicProfileRetry(); return { ok: false }; }
            const meta = user.user_metadata || {};
            const emailPrefix = (user.email || '').split('@')[0] || '';
            // Fall back to the name saved on the login account itself, so a profile that hasn't loaded
            // yet (or was never filled in) still publishes a real name instead of nothing
            const typedName = (profileData.name || '').trim() || String(meta.full_name || meta.name || '').trim();
            const typedUsername = (profileData.username || '').trim();
            if (!typedName && !typedUsername) { schedulePublicProfileRetry(); return { ok: true }; }
            // Never publish the email prefix as someone's name -- use their real name or username only
            const name = typedName || typedUsername;
            if (!name) return { ok: true };
            const row = {
              user_id: user.id,
              name,
              pronouns: (profileData.pronouns || '').trim(),
              bio: profileData.bio || '',
              links: Array.isArray(profileData.links) ? profileData.links : [],
              // Discover only lists rows where deleted = false; a NULL here hid new people.
              deleted: false,
              updated_at: new Date().toISOString(),
            };
            // Only send a username when there is one: omitting it can't trip a NOT NULL / unique
            // constraint on the column, and never overwrites a username already saved on the server
            if (typedUsername) row.username = typedUsername;
            if (profileData.photo && String(profileData.photo).indexOf('data:') !== 0) row.photo = profileData.photo;
            else if (profileData.photoCleared) row.photo = null;

            const isUsernameError = (err) => !!err && err.code === '23505' && /username/i.test(err.message || err.details || '');
            let error = null;
            // Writes the row, and if the database says a column doesn't exist (older schema),
            // drops just that column and tries again.
            const writeRow = async (r) => {
              let e = null;
              // 1) Upsert keyed on user_id.
              ({ error: e } = await sb.from(PUBLIC_PROFILES_TABLE).upsert(r, { onConflict: 'user_id' }));
              // 2) Fallback: update the existing row, or insert a new one.
              if (e && !isUsernameError(e) && !missingColumnFromError(e)) {
                const upd = await sb.from(PUBLIC_PROFILES_TABLE).update(r).eq('user_id', user.id).select('user_id');
                if (!upd.error && upd.data && upd.data.length) e = null;
                else if (!upd.error) {
                  const ins = await sb.from(PUBLIC_PROFILES_TABLE).insert(r);
                  e = ins.error || null;
                } else e = upd.error;
              }
              return e;
            };
            let attemptRow = Object.assign({}, row);
            for (let attempt = 0; attempt < 8; attempt++) {
              error = await writeRow(attemptRow);
              if (!error || isUsernameError(error)) break;
              const badCol = missingColumnFromError(error);
              if (badCol && badCol in attemptRow && badCol !== 'user_id') { delete attemptRow[badCol]; continue; }
              if (/deleted/i.test(error.message || '') && 'deleted' in attemptRow) { delete attemptRow.deleted; continue; }
              break;
            }
            if (error) {
              console.warn('Syncing public profile failed:', error);
              const isUsernameConflict = isUsernameError(error);
              if (!isUsernameConflict) schedulePublicProfileRetry();
              return { ok: false, usernameConflict: isUsernameConflict, error };
            }
            publicProfileSyncRetries = 0;
            return { ok: true };
          } catch (e) {
            console.warn('Syncing public profile failed:', e);
            schedulePublicProfileRetry();
            return { ok: false, error: e };
          }
        }

        let profileData = {
          name: '',
          username: '',
          pronouns: '',
          bio: '',
          gender: '',
          photo: null,
          // True once the person has explicitly removed their photo (see deleteProfilePicture below)
          photoCleared: false,
          // Timestamp (ms) of the last time the person edited their own profile
          updatedAt: 0,
          link: '',
          links: []
        };

        // Restores profileData to the same shape as its initial value above, in place (same object
        // reference, so anything that captured the reference stays in sync)
        function resetProfileDataToDefault(){
          profileData.name = '';
          profileData.username = '';
          profileData.pronouns = '';
          profileData.bio = '';
          profileData.gender = '';
          profileData.photo = null;
          profileData.photoCleared = false;
          profileData.updatedAt = 0;
          profileData.link = '';
          profileData.links = [];
        }

        // ---- Profile cache: last-known-good name/username/photo for this account, kept in
        // localStorage so it's available INSTANTLY the next time this account logs in --
        const PROFILE_CACHE_PREFIX = 'stitchProfileCache:';

        function profileCacheKeyForUser(userId){
          return userId ? (PROFILE_CACHE_PREFIX + userId) : null;
        }

        function saveProfileCacheSnapshot(userId){
          try {
            if (!userId || typeof localStorage === 'undefined') return;
            // Nothing worth caching yet (e.g. a brand-new account that hasn't finished profile setup)
            if (!((profileData.name || '').trim() || (profileData.username || '').trim())) return;
            const key = profileCacheKeyForUser(userId);
            const snapshot = {
              name: profileData.name || '',
              username: profileData.username || '',
              pronouns: profileData.pronouns || '',
              bio: profileData.bio || '',
              // A photo mid-upload can briefly be a data
              photo: (profileData.photo && String(profileData.photo).indexOf('data:') === 0) ? null : (profileData.photo || null),
              photoCleared: !!profileData.photoCleared,
              updatedAt: Number(profileData.updatedAt) || 0,
              links: Array.isArray(profileData.links) ? profileData.links : [],
            };
            localStorage.setItem(key, JSON.stringify(snapshot));
          } catch (e) { /* storage full/unavailable/private-mode -- caching is a nicety, never worth breaking the profile over */ }
        }

        // Loads this account's cached snapshot straight into the live profileData object (same
        // reference, so anything holding onto it stays in sync), resetting to defaults first so
        function hydrateProfileFromCache(userId){
          // Always reset first, even when this userId has no cached snapshot
          if (typeof resetProfileDataToDefault === 'function') resetProfileDataToDefault();
          try {
            const key = profileCacheKeyForUser(userId);
            if (!key || typeof localStorage === 'undefined') return false;
            const raw = localStorage.getItem(key);
            if (!raw) return false;
            const cached = JSON.parse(raw);
            if (!cached || typeof cached !== 'object') return false;
            Object.assign(profileData, cached);
            return true;
          } catch (e) { return false; }
        }

        function clearProfileCacheSnapshot(userId){
          try {
            const key = profileCacheKeyForUser(userId);
            if (key && typeof localStorage !== 'undefined') localStorage.removeItem(key);
          } catch (e) {}
        }

        // Belt-and-suspenders sweep for sign-out on a shared/public device, matching
        // clearAllFeedCaches in feed.js
        function clearAllProfileCaches(){
          try {
            if (typeof localStorage === 'undefined') return;
            Object.keys(localStorage).forEach(k => {
              if (k.indexOf(PROFILE_CACHE_PREFIX) === 0) localStorage.removeItem(k);
            });
          } catch (e) {}
        }

        // ---- Profile screen render ----
        function hasCompleteProfile(){
          return !!((profileData.name || '').trim() && (profileData.username || '').trim());
        }
        function requireCompleteProfile(){
          if (hasCompleteProfile()) return true;
          openAppAlertModal('Add your full name and a username before you can do that.');
          openEditProfileModal();
          return false;
        }

        const PRONOUN_OPTIONS = ['He/Him', 'She/Her', 'They/Them', 'Prefer not to say'];

        let lastOwnPhotoRestoreAt = 0;
        function maybeRestoreOwnPhotoFromPublicRow(){
          if (profileData.photo || profileData.photoCleared) return;
          if (Date.now() - lastOwnPhotoRestoreAt < 15000) return;
          lastOwnPhotoRestoreAt = Date.now();
          getCachedAuthUser().then(user => { if (user && typeof restoreProfileFromPublicRow === 'function') restoreProfileFromPublicRow(user.id); }).catch(() => {});
        }

        // The profile never shows an error message
        function profileIsEmpty(){
          return !(profileData.name || '').trim() && !(profileData.username || '').trim();
        }
        function profileLoadBannerHTML(){ return ''; }
        function retryLoadProfile(){
          if (typeof reloadProfileNow === 'function') reloadProfileNow(true);
        }

        // Display-only fallback (never saved or published): the name on the login account, and the
        // email prefix as a handle, so the header is never blank while the profile loads
        let profileDisplayFallback = { name: '', username: '' };
        async function loadProfileDisplayFallback(){
          try {
            if (typeof getCachedAuthUser !== 'function') return;
            const user = await getCachedAuthUser();
            if (!user) return;
            const meta = user.user_metadata || {};
            profileDisplayFallback = {
              name: String(meta.full_name || meta.name || '').trim(),
              username: ((user.email || '').split('@')[0] || '').trim()
            };
            if (profileIsEmpty() && typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
          } catch (e) {}
        }
        function profileShownName(){ return (profileData.name || '').trim() || profileDisplayFallback.name; }
        function profileShownUsername(){ return (profileData.username || '').trim() || profileDisplayFallback.username; }
        function profileNamePlaceholderHTML(width){
          return `<span class="skel-line skel-shimmer" style="display:inline-block;width:${width};height:0.9em;vertical-align:middle;"></span>`;
        }
        function profileUsernameHTML(){
          const u = profileShownUsername();
          return u ? `<span class="nm-inner">${escapeHtml(u)}</span>` : profileNamePlaceholderHTML('7rem');
        }
        // A name on a profile: long ones get smaller and stop after two lines (the full name shows on hover / to screen readers)
        function longNameHTML(n){
          const l = String(n).length;
          return `<span class="nm-txt${l > 34 ? ' nm-s' : l > 20 ? ' nm-m' : ''}" title="${escapeHtml(n)}">${escapeHtml(n)}</span>`;
        }
        function profileNameHTML(){
          const n = profileShownName();
          const vb = (typeof _myVerified !== 'undefined' && _myVerified && typeof verifiedBadge === 'function') ? `<span style="display:inline-flex;vertical-align:-2px;margin-left:4px;">${verifiedBadge()}</span>` : '';
          return (n ? longNameHTML(n) : profileNamePlaceholderHTML('9rem')) + vb + (profileData.pronouns ? ` <span class="nm-pro font-normal text-gray-400">${escapeHtml(profileData.pronouns)}</span>` : '');
        }

        // Keeps trying (quietly, with a short backoff) until the profile has real data, and again
        // whenever the connection comes back or the app returns to the foreground
        let profileAutoLoadTimer = null;
        let profileAutoLoadAttempts = 0;
        function startProfileAutoLoad(){
          if (profileAutoLoadTimer || !profileIsEmpty()) { if (!profileIsEmpty()) profileAutoLoadAttempts = 0; return; }
          const delay = Math.min(6000, 1200 + profileAutoLoadAttempts * 800);
          profileAutoLoadAttempts++;
          profileAutoLoadTimer = setTimeout(async () => {
            profileAutoLoadTimer = null;
            if (!profileIsEmpty()) { profileAutoLoadAttempts = 0; return; }
            try { if (typeof reloadProfileNow === 'function') await reloadProfileNow(true); } catch (e) {}
            if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
            startProfileAutoLoad();
          }, delay);
        }
        window.addEventListener('online', () => { profileAutoLoadAttempts = 0; startProfileAutoLoad(); });
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { profileAutoLoadAttempts = 0; startProfileAutoLoad(); } });

        function renderProfile(){
          if (profileIsEmpty()) {
            if (typeof reloadProfileNow === 'function') reloadProfileNow(false);
            loadProfileDisplayFallback();
            startProfileAutoLoad();
          }
          maybeRestoreOwnPhotoFromPublicRow();
          const screenEl = document.getElementById('screen');
          if (screenEl && document.getElementById('profile-tab-content')) {
            patchProfileHeaderInPlace();
            return;
          }
          screenEl.innerHTML = profileScreenHTML();
          lastRenderedProfileGridKey = profileTabContentKey();
        }

        // Fingerprint of whatever is currently sitting inside #profile-tab-content, so
        // patchProfileHeaderInPlace (below) can tell whether the grid actually needs to be
        let lastRenderedProfileGridKey = null;

        function profileTabContentKey(){
          const items = (profileTab === 'reposts') ? feedPosts.filter(p => p.reposted)
            : (profileTab === 'saved') ? feedPosts.filter(p => p.saved)
            : feedPosts.filter(p => p.mine && !p.isRepost);
          // Not just IDs: also fold in whether each post still has its reposted/saved flag and its
          // media, so an unsave/un-repost or an edit is still picked up even if the ID list is
          return profileTab + '|' + items.map(p => `${p.id}:${p.reposted?1:0}:${p.saved?1:0}:${p.uploading?1:0}:${p.mediaHtml?1:0}`).join(',');
        }

        // The Admin Dashboard / Dashboard buttons no longer live on the Profile page: both are opened from the
        // Career Space menu (careerMenuDashItemHTML in jobs.js). Kept as an empty stub so older callers still work.
        function profileAdminDashboardButtonHTML(){
          return '';
        }

        // Repaints just this button
        function refreshProfilePosterButton(){
          const el = document.getElementById('profile-admin-btn-el');
          if (el) el.innerHTML = profileAdminDashboardButtonHTML();
        }

        function patchProfileHeaderInPlace(){
          const usernameEl = document.getElementById('profile-username-el');
          const photoEl = document.getElementById('profile-photo-el');
          const nameEl = document.getElementById('profile-name-el');
          const bioEl = document.getElementById('profile-bio-el');
          const linksEl = document.getElementById('profile-links-el');
          const postsCountEl = document.getElementById('profile-posts-count-el');
          const networkCountEl = document.getElementById('profile-network-count-el');
          if (!usernameEl || !photoEl || !nameEl || !bioEl || !linksEl || !postsCountEl || !networkCountEl) {
            const screenEl = document.getElementById('screen');
            if (screenEl) screenEl.innerHTML = profileScreenHTML();
            return;
          }
          const loadBannerEl = document.getElementById('profile-load-banner-el');
          if (loadBannerEl) loadBannerEl.innerHTML = profileLoadBannerHTML();
          usernameEl.innerHTML = profileUsernameHTML();
          photoEl.outerHTML = profilePhotoButtonHTML();
          nameEl.innerHTML = profileNameHTML();
          bioEl.textContent = profileData.bio;
          linksEl.innerHTML = profileLinksHTML(profileData.links);
          postsCountEl.textContent = myPostsCount();
          networkCountEl.textContent = networkConnectionCount();
          // Admin status resolves asynchronously (see profileAdminDashboardButtonHTML above)
          const adminBtnEl = document.getElementById('profile-admin-btn-el');
          if (adminBtnEl) adminBtnEl.innerHTML = profileAdminDashboardButtonHTML();
          const tabsEl = document.getElementById('profile-tabs');
          if (tabsEl) tabsEl.innerHTML = profileTabsHTML();
          // Only rebuild the posts grid when what it should show has actually changed (different
          // account, different posts, a save/repost toggle, etc)
          const tabContentEl = document.getElementById('profile-tab-content');
          const newKey = profileTabContentKey();
          if (tabContentEl && newKey !== lastRenderedProfileGridKey) {
            tabContentEl.innerHTML = profileTabContent();
            lastRenderedProfileGridKey = newKey;
          }
        }

        function profilePhotoButtonHTML(){
          // If a photo URL fails to load, fall back to the plain silhouette placeholder
          // instead of the browser's broken-image glyph.
          const hasPhoto = !!profileData.photo && photoIsReady(profileData.photo);
          const media = hasPhoto
            ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(profileData.photo))}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
               <div class="w-full h-full items-center justify-center" style="display:none;">${avFace(avMe(), 'user', 'w-9 h-9')}</div>`
            : avFace(avMe(), 'user', 'w-9 h-9');
          return `<button id="profile-photo-el" ${hasPhoto ? `onclick="viewProfilePhoto('${escapeForJsAttr(profileData.photo)}', '${escapeForJsAttr(profileData.name || '')}')"` : ''} class="ph-av w-20 h-20 rounded-full overflow-hidden flex items-center justify-center" style="color:${NAVY};background:rgba(10,37,64,0.14);">${media}</button>`;
        }

        function profileScreenHTML(asOverlay){
          return `
          <div id="profile-screen-root">
            <div class="px-5 pb-3 flex items-center justify-between" style="padding-top:var(--top-safe-pad);">
              ${asOverlay ? '<span style="flex:1;min-width:0;"></span>' : `<button type="button" onclick="switchTab(0)" class="ph-back-btn" aria-label="Back to Home"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span style="flex:1;min-width:0;"></span>`}
              <div class="flex items-center">
                <button onclick="openOverlay('profileMenu')" class="ph-gear-panel flex items-center justify-center" aria-label="Settings">${gradIcon('<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>')}</button>
              </div>
            </div>

            <div id="profile-load-banner-el">${profileLoadBannerHTML()}</div>
            <div class="p-5">
              <div class="flex items-center gap-5 mb-4">
                <div class="relative flex-shrink-0">
                  ${profilePhotoButtonHTML()}
                </div>
                <div class="flex-1">
                  <div id="profile-name-el" class="font-bold text-base">${profileNameHTML()}</div>
                  <div id="profile-username-el" class="ph-username">${profileUsernameHTML()}</div>
                  <div class="flex items-start gap-6">
                    <div class="text-left"><div class="text-base font-bold" id="profile-posts-count-el">${myPostsCount()}</div><div class="text-[11px] text-gray-500 whitespace-nowrap">Posts</div></div>
                    <button onclick="openOverlay('myContacts')" class="text-left"><div class="text-base font-bold" id="profile-network-count-el">${networkConnectionCount()}</div><div class="text-[11px] text-gray-500 whitespace-nowrap">My Network</div></button>
                  </div>
                </div>
              </div>

              <div id="profile-bio-el" class="text-sm text-gray-600 mb-4">${escapeHtml(profileData.bio)}</div>
              <div id="profile-links-el">${profileLinksHTML(profileData.links)}</div>

              <div class="flex gap-3 mb-4">
                <button onclick="openEditProfileModal()" class="profile-sq-btn flex-1 bg-gray-100 py-2.5 font-medium text-sm">Edit profile</button>
                <button onclick="openOverlay('profileQR')" class="profile-sq-btn flex-1 bg-gray-100 py-2.5 font-medium text-sm">Share profile</button>
              </div>
            </div>

            <div class="flex border-t border-gray-200" id="profile-tabs">${profileTabsHTML()}</div>
            <div class="px-5" id="profile-tab-content">${profileTabContent()}</div>
          </div>`;
        }

        // "View full profile" normally jumps to the main Profile tab (switchTab(4)), but that
        // fully leaves whatever tab the person was on
        function myProfileOverlayHTML(){
          return `<div class="absolute inset-0 overflow-y-auto bg-white no-scrollbar">${profileScreenHTML(true)}</div>`;
        }

        function viewMyFullProfile(){
          closeRightPanel();
          if (typeof currentTab !== 'undefined' && currentTab === 2) {
            openOverlay('myFullProfile');
          } else {
            switchTab(4);
          }
        }

        let profileTab = 'posts';

        function profileTabsHTML(){
          const tabBtn = (key, icon) => `
            <button type="button" onclick="profileTabSwitch('${key}')" class="flex-1 flex justify-center py-3 ${profileTab === key ? `border-b-2 border-[${ROYAL}] text-[${NAVY}]` : 'text-gray-400'}" style="cursor:pointer;">${Icon(icon + 'Outline','w-5 h-5')}</button>`;
          return tabBtn('posts','grid') + tabBtn('reposts','repost') + tabBtn('saved','bookmark');
        }

        function profileGridItem(post, source){
          // A post still being uploaded has no mediaHtml yet
          if (post.uploading) {
            return `<div class="relative w-full aspect-square overflow-hidden bg-gray-100" style="border-radius:0;">${uploadingMediaSkeletonHtml(post.uploadCount || 1)}</div>`;
          }
          const isMulti = !!(post.mediaHtml && /post-media-grid/.test(post.mediaHtml));
          let inner;
          let mediaType = null; 
          if (isMulti) {
            const firstTag = post.mediaHtml.match(/<(img|video)[^>]*\ssrc="([^"]+)"[^>]*>/i);
            if (firstTag) {
              mediaType = firstTag[1].toLowerCase() === 'video' ? 'video' : 'photo';
              inner = firstTag[0];
            } else {
              // Couldn't pull out the first tile's tag
              mediaType = 'photo';
              inner = post.mediaHtml;
            }
          } else if (post.mediaHtml) {
            const videoMatch = post.mediaHtml.match(/<video[^>]*\ssrc="([^"]+)"/i);
            if (videoMatch) {
              mediaType = 'video';
              inner = `<video src="${videoMatch[1]}" class="w-full h-full object-cover pointer-events-none" muted playsinline preload="metadata"></video>`;
            } else {
              mediaType = 'photo';
              inner = post.mediaHtml;
            }
          } else {
            inner = `<div class="w-full h-full bg-gray-100 flex items-center justify-center p-2"><div class="text-[9px] leading-tight text-gray-500 text-center overflow-hidden" style="display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;">${escapeHtml(post.body||'')}</div></div>`;
          }
          // Badge sits on a small dark pill (not just a drop-shadowed icon) so it reads clearly over
          // bright/white photos too, and a title attribute spells it out for anyone hovering on
          const typeBadge = mediaType ? `<div class="absolute bottom-1.5 right-1.5 text-white flex items-center justify-center" title="${mediaType === 'video' ? 'Video' : 'Photo'}" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));">${mediaType === 'video' ? '<svg viewBox="0 0 24 24" class="w-4 h-4" fill="currentColor" aria-hidden="true" focusable="false"><rect x="1.5" y="5.5" width="14" height="13" rx="3"/><path d="M17.5 10.2l4.6-3.1c.5-.3 1.1 0 1.1.6v8.6c0 .6-.6.9-1.1.6l-4.6-3.1z"/></svg>' : '<svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="8" cy="7.5" r="2.4"/><path d="M1.5 20.5L9 9.5l5 7.2 2.6-3.4L22.5 20.5z"/></svg>'}</div>` : '';
          // View count, bottom-left like Instagram: eye icon + compact number (259K, 1.4M). A soft dark
          // fade at the bottom keeps it readable over bright or white photos.
          const __viewCount = Math.max(0, Number(post.views) || 0);
          const __viewText = (typeof formatCount === 'function') ? formatCount(__viewCount) : String(__viewCount);
          const viewsBadge = `<div class="absolute left-0 right-0 bottom-0 pointer-events-none" style="height:46px;background:linear-gradient(to top,rgba(0,0,0,0.42),rgba(0,0,0,0));"></div><div class="absolute bottom-1.5 left-1.5 text-white flex items-center pointer-events-none" title="${__viewCount} view${__viewCount === 1 ? '' : 's'}" style="gap:3px;font-family:'Gendy','Montserrat',sans-serif;font-size:12px;font-weight:400;line-height:1;text-shadow:0 1px 2px rgba(0,0,0,0.6);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));">${Icon('eye','views-eye')}<span style="font-family:'Gendy','Montserrat',sans-serif;line-height:1;">${__viewText}</span></div>`;
          return `<div onclick="openPostFeedFrom('${source||'mine'}', ${post.id})" class="relative w-full aspect-square overflow-hidden bg-gray-100" style="border-radius:0;cursor:pointer;">${inner}${isMulti ? `<div class="absolute top-1.5 right-1.5 text-white" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));" title="Multiple items">${Icon('copy','w-4 h-4')}</div>` : ''}${viewsBadge}${typeBadge}</div>`;
        }

        function byNewestFirst(a, b){
          return (Number(b.id) || 0) - (Number(a.id) || 0);
        }

        function profileTabContent(){
          const emptyState = (text) => `<div class="text-gray-400 text-sm text-center py-10">${text}</div>`;
          if (profileTab === 'reposts') {
            const items = feedPosts.filter(p => p.reposted).sort(byNewestFirst);
            return items.length ? `<div class="profile-thumb-grid">${items.map(p => profileGridItem(p,'reposts')).join('')}</div>` : emptyState('Posts you repost will show up here.');
          }
          if (profileTab === 'saved') {
            const items = feedPosts.filter(p => p.saved).sort(byNewestFirst);
            return items.length ? `<div class="profile-thumb-grid">${items.map(p => profileGridItem(p,'saved')).join('')}</div>` : emptyState('Posts you save will show up here.');
          }
          // Excludes repost cards (see myPostsCount in feed.js) so the "Posts" grid and its count
          // always agree with each other and with what shows up as your own uploads in the main
          const items = feedPosts.filter(p => p.mine && !p.isRepost).sort(byNewestFirst);
          return items.length ? `<div class="profile-thumb-grid">${items.map(p => profileGridItem(p,'mine')).join('')}</div>` : emptyState('Your posts will show up here.');
        }

        let rightPanelMode = null; 

        // ---- Desktop right panel (profile/discover/notebook/job-plan) ----
        function openRightPanel(mode, syncNav){
          const appShellForCheck = document.getElementById('app-shell');
          if (appShellForCheck && appShellForCheck.classList.contains('messaging-split')) return;
          rightPanelMode = mode;
          if (mode === 'profile' || mode === 'discover') { if (!discoverPeopleLoaded) loadDiscoverPeople(); }
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) appShellEl.classList.add('right-panel-open');
          if (syncNav !== false) {
            const dnav4 = document.getElementById('dnav-4');
            if (dnav4) dnav4.classList.toggle('dnav-active', mode === 'profile');
            if (mode === 'profile') {
              for (let i = 0; i < 4; i++) {
                const el = document.getElementById('dnav-' + i);
                if (el) el.classList.remove('dnav-active');
              }
            }
          }
          renderRightPanelBody();
        }

        function closeRightPanel(){
          rightPanelMode = null;
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) { appShellEl.classList.remove('right-panel-open'); appShellEl.classList.remove('rp-collapsed'); }
          const dnav4 = document.getElementById('dnav-4');
          if (dnav4) dnav4.classList.remove('dnav-active');
        }

        function collapseRightPanel(){
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) appShellEl.classList.add('rp-collapsed');
        }

        function expandRightPanel(){
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) appShellEl.classList.remove('rp-collapsed');
        }

        function toggleRightPanelCollapse(){
          const appShellEl = document.getElementById('app-shell');
          if (!appShellEl) return;
          appShellEl.classList.toggle('rp-collapsed');
        }

        const RP_MIN_WIDTH = 340;
        const RP_MAX_WIDTH = 760;
        const RP_DEFAULT_WIDTH = 480;

        function setRPWidth(px){
          const clamped = Math.max(RP_MIN_WIDTH, Math.min(RP_MAX_WIDTH, Math.round(px)));
          document.documentElement.style.setProperty('--rp-width', clamped + 'px');
          return clamped;
        }

        function rpStartDrag(e){
          if (e.cancelable) e.preventDefault();
          const panel = document.getElementById('desktop-right-panel');
          const resizer = document.getElementById('rp-resizer');
          if (panel) panel.classList.add('rp-dragging');
          if (resizer) resizer.classList.add('rp-dragging');
          document.body.style.userSelect = 'none';
          const move = (ev) => {
            const x = ev.touches ? ev.touches[0].clientX : ev.clientX;
            setRPWidth(window.innerWidth - x);
          };
          const up = () => {
            if (panel) panel.classList.remove('rp-dragging');
            if (resizer) resizer.classList.remove('rp-dragging');
            document.body.style.userSelect = '';
            window.removeEventListener('mousemove', move);
            window.removeEventListener('mouseup', up);
            window.removeEventListener('touchmove', move);
            window.removeEventListener('touchend', up);
          };
          window.addEventListener('mousemove', move);
          window.addEventListener('mouseup', up);
          window.addEventListener('touchmove', move, { passive: true });
          window.addEventListener('touchend', up);
        }

        function rightPanelTitle(){
          if (rightPanelMode === 'profile') return 'Profile';
          if (inWorkspaceNow() && (rightPanelMode === 'discover' || rightPanelMode === 'profile' || rightPanelMode === 'notes')) return 'Notes';
          if (rightPanelMode === 'notes') return 'Notes';
          if (rightPanelMode === 'discover') return 'Discover';
          if (rightPanelMode === 'notebook') return inLectureCall ? 'Class Pad' : (inExamAnnotate ? 'Annotate' : 'Notebook');
          if (rightPanelMode === 'jobplan') return 'Plan Here';
          if (rightPanelMode === 'aihistory') return 'Chat History';
          if (rightPanelMode === 'pinned') return 'Pinned Messages';
          if (rightPanelMode === 'contact') { try { const m = activeConvoMetaSafe(activeConvoId); if (m && m.icon === 'users') return (window.CW && /^(collab-|c\d{12,}-[0-9a-f]{8,}$)/.test(String(activeConvoId || ''))) ? 'Collaboration info' : 'Group info'; } catch (e) {} return 'Contact details'; }
          if (rightPanelMode === 'file') return (lecturePreview && lecturePreview.name) || 'File';
          return '';
        }

        function renderRightPanelBody(){
          const body = document.getElementById('desktop-right-panel-body');
          const headerBar = document.getElementById('desktop-right-panel-header');
          const title = document.getElementById('desktop-right-panel-title');
          const actions = document.getElementById('desktop-right-panel-actions');
          if (headerBar) headerBar.style.display = (rightPanelMode === 'file') ? 'none' : '';
          if (title) title.textContent = rightPanelTitle();
          if (actions) {
            const modeActionsHTML = (rightPanelMode === 'aihistory') ? rightPanelAIHistoryActionsHTML() : (rightPanelMode === 'contact' ? `${typeof cpPinBtn === 'function' ? cpPinBtn(activeConvoId) : ''}<button type="button" onclick="closeContactPanel()" aria-label="Close contact info" title="Close" class="p-2 rounded-full text-gray-500 hover:bg-gray-100">${Icon('close','w-4 h-4')}</button>` : '');
            actions.innerHTML = `<div class="flex items-center gap-1">${modeActionsHTML}</div>`;
          }
          if (!body) return;
          if (window.innerWidth >= 1100) { body.classList.remove('rp-swap'); void body.offsetWidth; body.classList.add('rp-swap'); }
          if (rightPanelMode === 'notes' || (inWorkspaceNow() && (rightPanelMode === 'discover' || rightPanelMode === 'profile'))) body.innerHTML = rightPanelNotesHTML();
          else if (rightPanelMode === 'profile') body.innerHTML = rightPanelProfileHTML();
          else if (rightPanelMode === 'discover') body.innerHTML = rightPanelDiscoverHTML();
          else if (rightPanelMode === 'notebook') body.innerHTML = rightPanelNotebookHTML();
          else if (rightPanelMode === 'jobplan') body.innerHTML = rightPanelJobPlanHTML();
          else if (rightPanelMode === 'aihistory') body.innerHTML = rightPanelAIHistoryHTML();
          else if (rightPanelMode === 'pinned') body.innerHTML = rightPanelPinnedHTML();
          else if (rightPanelMode === 'contact') body.innerHTML = rightPanelContactHTML();
          else if (rightPanelMode === 'file') {
            body.innerHTML = lecturePreviewHTML();
            if (lecturePreview && lecturePreview.kind === 'pdf' && lecturePreview.status === 'ready') renderPreviewPdfPage();
          } else body.innerHTML = '';
        }

        // Desktop chat: the panel beside an open conversation shows who you're talking to
        function openContactPanel(){
          rightPanelMode = 'contact';
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) appShellEl.classList.add('right-panel-open');
          try { if (typeof ensureConvoContactDetails === 'function') ensureConvoContactDetails(); } catch (e) {}
          renderRightPanelBody();

        }
        function closeContactPanel(){
          window.__cpOpenedByTap = false;
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact') closeRightPanel();
        }
        function restoreRightPanelAfterChat(){
          window.__cpOpenedByTap = false;
          if (window.innerWidth < 1100) return;
          if (rightPanelMode === 'contact') { if (currentTab === 3) openRightPanel('profile', false); else closeRightPanel(); }
        }
        // Beside an open chat: contact details. Name and bio first, then call / mute / favourite tiles,
        // what has been shared in the chat, shared collaborations, and report / block / delete.
        window.__rcpTab = window.__rcpTab || 'media';
        function setContactMediaTab(t){ window.__rcpTab = t; renderRightPanelBody(); }
        function rightPanelContactHTML(){
          try {
            if (typeof activeConvoId === 'undefined' || !activeConvoId) throw new Error('no chat');
            const meta = activeConvoMetaSafe(activeConvoId);
            if (!meta) throw new Error('no meta');
            // Groups keep the original group page
            // Same contact info / group info page as on phones (new look)
            if (typeof convoProfileHTML === 'function') return convoProfileHTML(true);
            const pdCached = (meta.otherUserId && typeof personProfileCache !== 'undefined') ? personProfileCache[meta.otherUserId] : null;
            const pd = pdCached && pdCached.details ? pdCached.details : null;
            const name = (pd && pd.name) || convoDisplayName(meta) || 'Contact';
            const handle = pd && pd.username && pd.username !== name ? '@' + String(pd.username).replace(/^@/, '') : '';
            const subline = [pd && pd.pronouns ? pd.pronouns : '', handle].filter(Boolean).join(' \u00b7 ');
            const status = (typeof convoLastSeenText === 'function') ? convoLastSeenText(meta) : '';
            const photo = (pd && pd.photo) || meta.photo || null;
            const ini = (String(name).replace(/^@/, '').trim().split(/\s+/).filter(Boolean).map((w, i, arr) => (i === 0 || i === arr.length - 1) ? w.charAt(0) : '').join('') || 'S').toUpperCase().slice(0, 2);
            const av = photo
              ? `<img src="${escapeHtml(photo)}" alt="" style="width:100%;height:100%;object-fit:cover;" onerror="this.remove()">`
              : avFace(name, 'user', 'w-9 h-9');
            const blocked = isConvoBlocked(meta);
            const favorited = isConvoFavorite(activeConvoId);
            const notifOn = isConvoNotifEnabled(activeConvoId);
            const reported = isConvoReported(activeConvoId);
            const { images, docs, links } = collectConvoMedia(activeConvoId);
            const tab = window.__rcpTab || 'media';
            const tile = (cls, onclick, icon, label) => `<button type="button" onclick="${onclick}" class="rcp-act ${cls || ''}">${Icon(icon,'w-5 h-5')}<span>${label}</span></button>`;
            let body = '';
            if (tab === 'media') {
              const shown = images.slice(-8).reverse();
              body = shown.length ? `<div class="rcp-grid">${shown.map(f => {
                const u = f.url || f.dataUrl || '';
                const src = u ? ((typeof chatMediaSrc === 'function') ? chatMediaSrc(u) : u) : '';
                const isImg = f.type && f.type.startsWith('image/') && src;
                const isVid = f.type && f.type.startsWith('video/') && src;
                return `<div onclick="openConvoMediaLinksDocs()" class="rcp-cell">${isImg ? `<img src="${escapeHtml(src)}" alt="" loading="lazy">` : isVid ? `<video src="${escapeHtml(src)}#t=0.1" preload="metadata" muted playsinline></video><span class="rcp-play">${Icon('play','w-3 h-3')}</span>` : Icon('video','w-5 h-5')}</div>`;
              }).join('')}</div>` : '<div class="rcp-empty">No photos or videos yet.</div>';
            } else if (tab === 'links') {
              body = links.length ? links.slice(-6).reverse().map(l => `<button type="button" onclick="openExternalUrl('${escapeForJsAttr(String(l).startsWith('http') ? String(l) : 'https://' + String(l))}')" class="rcp-item"><span class="rcp-ic">${Icon('link','w-4 h-4')}</span><span class="rcp-it"><b>${escapeHtml(String(l).replace(/^https?:\/\//, ''))}</b></span></button>`).join('') : '<div class="rcp-empty">No links yet.</div>';
            } else {
              body = docs.length ? docs.slice(-6).reverse().map(d => `<button type="button" onclick="openConvoMediaLinksDocs(); setConvoMediaTab('docs')" class="rcp-item"><span class="rcp-ic">${Icon('doc','w-4 h-4')}</span><span class="rcp-it"><b>${escapeHtml(d.name || 'Document')}</b></span></button>`).join('') : '<div class="rcp-empty">No documents yet.</div>';
            }
            const tabBtn = (key, label, n) => `<button type="button" onclick="setContactMediaTab('${key}')" class="rcp-tab ${tab === key ? 'on' : ''}">${label}<em>${n}</em></button>`;
            const collabs = (typeof collabConvos !== 'undefined') ? collabConvos : [];
            const collabHtml = collabs.length
              ? collabs.map(c => `<button type="button" onclick="openConversation('${c.id}')" class="rcp-item"><span class="rcp-ic">${Icon('users','w-4 h-4')}</span><span class="rcp-it"><b>${escapeHtml(c.name)}</b>${c.members ? `<small>${c.members.length} members</small>` : ''}</span></button>`).join('')
              : `<div class="rcp-empty">No collaborations with ${escapeHtml(meta.name)} yet.</div>`;
            const row = (cls, fn, icon, label) => `<button type="button" onclick="${fn}" class="rcp-row ${cls}">${Icon(icon,'w-4 h-4')}<span>${label}</span></button>`;
            return `
              <div class="rcp">
                <div class="rcp-top">
                  <div class="rcp-av${photo ? '' : ' rcp-av-ph'}">${av}</div>
                  <div class="rcp-id">
                    <div class="rcp-nm">${escapeHtml(name)}</div>
                    ${subline ? `<div class="rcp-sub">${escapeHtml(subline)}</div>` : ''}
                    ${status ? `<div id="convo-profile-status" class="rcp-sub">${escapeHtml(status)}</div>` : ''}
                  </div>
                </div>
                ${pd && pd.bio ? `<div class="rcp-bio">${escapeHtml(pd.bio)}</div>` : ''}
                ${pd && typeof profileLinksHTML === 'function' ? profileLinksHTML(pd.links) : ''}
                <div class="rcp-acts">
                  ${tile('', `startCall(activeConvoId,'video')`, 'video', 'Video')}
                  ${tile('', `startCall(activeConvoId,'audio')`, 'phoneOutline', 'Voice')}
                  ${tile(notifOn ? '' : 'on', 'toggleConvoNotifPref()', 'bellOutline', notifOn ? 'Mute' : 'Muted')}
                  ${tile(favorited ? 'on' : '', 'toggleFavoriteConvo()', 'star', favorited ? 'Favourited' : 'Favourite')}
                </div>
                <div class="rcp-sec"><b>Shared in this chat</b><button type="button" onclick="openConvoMediaLinksDocs()">See all</button></div>
                <div class="rcp-tabs">${tabBtn('media','Media',images.length)}${tabBtn('links','Links',links.length)}${tabBtn('docs','Docs',docs.length)}</div>
                ${body}
                <div class="rcp-sec" style="margin-top:20px"><b>Collaborations together</b></div>
                ${collabHtml}
                <div class="rcp-danger">
                  ${row('', 'reportConvo()', 'flag', reported ? 'Reported' : 'Report')}
                  ${row('red', 'toggleBlockFromConvoProfile()', 'block', blocked ? 'Unblock ' + escapeHtml(meta.name || '') : 'Block ' + escapeHtml(meta.name || ''))}
                  ${row('red', 'deleteConvoChat()', 'trash', 'Delete chat')}
                </div>
              </div>`;
          } catch (e) {
            return '<div class="p-5 text-sm text-gray-500 text-center">Open a conversation to see the contact here.</div>';
          }
        }

        function rightPanelProfileHTML(){
          return `
            <div class="p-5 text-center border-b border-gray-100">
              <div class="font-bold text-base mb-1">${escapeHtml(profileData.name)}</div>
              <div class="text-xs text-gray-500 mb-4">${escapeHtml(profileData.username)}</div>
              <div class="flex items-center justify-center gap-6 mb-4">
                <div class="text-center"><div class="text-base font-bold">${myPostsCount()}</div><div class="text-[11px] text-gray-500">Posts</div></div>
                <button onclick="openOverlay('myContacts')" class="text-center"><div class="text-base font-bold">${networkConnectionCount()}</div><div class="text-[11px] text-gray-500">My Network</div></button>
              </div>
              ${profileData.bio ? `<div class="text-sm text-gray-600 mb-4">${escapeHtml(profileData.bio)}</div>` : ''}
              ${profileLinksHTML(profileData.links, { center: true })}
              <div class="flex gap-2">
                <button onclick="viewMyFullProfile()" class="flex-1 bg-gray-100 py-2.5 rounded-2xl font-medium text-sm">View full profile</button>
                <button onclick="openEditProfileModal()" class="flex-1 bg-gray-100 py-2.5 rounded-2xl font-medium text-sm">Edit</button>
              </div>
            </div>
            <div class="px-5 pt-4 pb-5">
              <div class="font-semibold text-sm mb-3">Discover friends</div>
              <div id="discover-people-list">${discoverPeopleHTML()}</div>
            </div>`;
        }

        function rightPanelDiscoverHTML(){
          dsRecentExpanded = false;
          return `
            <div class="px-5 pb-5">
              <div class="ds-sticky" style="background:var(--panel-bg,#fff);">${dsFieldHTML({ panel: true })}</div>
              <div id="discover-people-list" data-ds="1">${dsBodyHTML()}</div>
            </div>`;
        }


        // ---- Personal notes (Workspace side panel) ----
        let userNotes = [];
        let userNotesLoaded = false;
        let userNotesUid = null;
        let notesView = 'list';
        let notesOpenId = null;
        let notesQuery = '';
        let notesSaveTimer = null;
        const NOTES_ICONS = {
          search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
          plus: '<path d="M12 5v14M5 12h14"/>',
          back: '<path d="M15 18l-6-6 6-6"/>',
          trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
          pin: '<path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/>',
          bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
          list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
          check: '<path d="M20 6L9 17l-5-5"/>',
          clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
        };
        function notesIcon(n, size){
          const z = size || 18;
          return `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${NOTES_ICONS[n] || ''}</svg>`;
        }
        function inWorkspaceNow(){
          const a = document.getElementById('app-shell');
          return !!(a && a.classList.contains('classroom-active'));
        }
        function notesSorted(){
          return userNotes.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.updated_at).localeCompare(String(a.updated_at)));
        }
        function notesCacheKey(){ return 'stitch_notes_v1_' + (userNotesUid || 'me'); }
        function notesCacheSave(){ try { localStorage.setItem(notesCacheKey(), JSON.stringify(userNotes)); } catch (e) {} }
        // Keeps only simple formatting; everything else is flattened to plain text
        function notesClean(html){
          const tpl = document.createElement('template');
          tpl.innerHTML = String(html || '');
          const ok = { B:1, STRONG:1, I:1, EM:1, UL:1, OL:1, LI:1, BR:1, DIV:1, P:1 };
          (function walk(node){
            Array.from(node.childNodes).forEach(ch => {
              if (ch.nodeType === 3) return;
              if (ch.nodeType !== 1) { ch.remove(); return; }
              if (ch.tagName === 'INPUT' && ch.getAttribute('type') === 'checkbox') {
                const on = ch.hasAttribute('checked');
                Array.from(ch.attributes).forEach(a => ch.removeAttribute(a.name));
                ch.setAttribute('type', 'checkbox'); ch.className = 'nt-chk';
                if (on) ch.setAttribute('checked', '');
                return;
              }
              walk(ch);
              if (ok[ch.tagName]) { Array.from(ch.attributes).forEach(a => ch.removeAttribute(a.name)); }
              else { while (ch.firstChild) node.insertBefore(ch.firstChild, ch); ch.remove(); }
            });
          })(tpl.content);
          return tpl.innerHTML;
        }
        function notesPlain(html){
          const d = document.createElement('div');
          d.innerHTML = String(html || '').replace(/<\/(div|p|li)>/gi, ' ').replace(/<br\s*\/?>/gi, ' ');
          return (d.textContent || '').replace(/\s+/g, ' ').trim();
        }
        function notesAgo(iso){
          const t = new Date(iso).getTime();
          if (!t) return '';
          const m = Math.floor((Date.now() - t) / 60000);
          if (m < 1) return 'Just now';
          if (m < 60) return m + 'm ago';
          const h = Math.floor(m / 60);
          if (h < 24) return h + 'h ago';
          const d = Math.floor(h / 24);
          if (d === 1) return 'Yesterday';
          if (d < 7) return new Date(t).toLocaleDateString(undefined, { weekday: 'short' });
          return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }
        async function loadUserNotes(force){
          if (userNotesLoaded && !force) return;
          try {
            const uid = await getCurrentUserId();
            if (!uid) return;
            userNotesUid = uid;
            if (!userNotes.length) {
              try { const c = JSON.parse(localStorage.getItem(notesCacheKey()) || '[]'); if (Array.isArray(c)) userNotes = c; } catch (e) {}
              notesRerenderIfOpen();
            }
            if (typeof isStitchTestAccount === 'function' && isStitchTestAccount()) { userNotesLoaded = true; return; }
            const sb = getSupabaseClient();
            if (!sb) return;
            const { data, error } = await sb.from('user_notes').select('id,title,body,pinned,created_at,updated_at').order('updated_at', { ascending: false }).limit(500);
            if (error) return;
            // Notes with edits still waiting to be saved stay as they are on screen
            const pending = notesSaveTimer ? userNotes.find(n => n.id === notesOpenId) : null;
            userNotes = (data || []).map(r => (pending && pending.id === r.id) ? pending : r);
            if (pending && !userNotes.find(n => n.id === pending.id)) userNotes.push(pending);
            userNotesLoaded = true;
            notesCacheSave();
            notesRerenderIfOpen();
          } catch (e) { console.warn('Loading notes failed:', e); }
        }
        function notesHost(){ return document.getElementById('ws-notes-host') || document.getElementById('desktop-right-panel-body'); }
        function notesRerenderIfOpen(){
          if (!document.getElementById('ws-notes-host') && (typeof rightPanelMode === 'undefined' || !rightPanelMode)) return;
          if (notesView === 'editor') return;
          if (document.getElementById('notes-root')) {
            const body = notesHost();
            if (body) body.innerHTML = rightPanelNotesHTML();
          }
        }
        async function notesPersist(n){
          notesCacheSave();
          try {
            const stl = document.getElementById('notes-save-state');
            if ((typeof isStitchTestAccount === 'function' && isStitchTestAccount()) || !getSupabaseClient()) { if (stl) stl.innerHTML = notesIcon('clock', 14) + ' Saved'; return; }
            const sb = getSupabaseClient();
            const { error } = await sb.from('user_notes').upsert({ id: n.id, title: n.title, body: n.body, pinned: !!n.pinned, updated_at: n.updated_at });
            const st = document.getElementById('notes-save-state');
            if (st) st.innerHTML = error ? 'Not saved, will retry' : notesIcon('clock', 14) + ' Saved';
          } catch (e) { console.warn('Saving note failed:', e); }
        }
        function notesQueueSave(){
          const n = userNotes.find(x => x.id === notesOpenId);
          if (!n) return;
          const titleEl = document.getElementById('note-title');
          const bodyEl = document.getElementById('note-body');
          if (titleEl) n.title = titleEl.value;
          if (bodyEl) n.body = notesClean(bodyEl.innerHTML);
          n.updated_at = new Date().toISOString();
          const st = document.getElementById('notes-save-state');
          if (st) st.textContent = 'Saving...';
          clearTimeout(notesSaveTimer);
          notesSaveTimer = setTimeout(() => { notesSaveTimer = null; notesPersist(n); }, 700);
        }
        function notesFlush(){
          if (!notesSaveTimer) return;
          clearTimeout(notesSaveTimer); notesSaveTimer = null;
          const n = userNotes.find(x => x.id === notesOpenId);
          if (n) notesPersist(n);
        }
        function notesNew(){
          const id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'n' + Date.now() + Math.random().toString(16).slice(2);
          const now = new Date().toISOString();
          const n = { id, title: '', body: '', pinned: false, created_at: now, updated_at: now };
          userNotes.unshift(n);
          notesCacheSave();
          notesOpen(id, true);
        }
        function notesOpen(id, fresh){
          notesView = 'editor'; notesOpenId = id;
          const body = notesHost();
          if (body) body.innerHTML = rightPanelNotesHTML();
          const el = document.getElementById(fresh ? 'note-title' : 'note-body');
          if (el) { try { el.focus(); } catch (e) {} }
        }
        function notesBack(){
          notesFlush();
          const n = userNotes.find(x => x.id === notesOpenId);
          // An untouched blank note is not worth keeping
          if (n && !n.title.trim() && !notesPlain(n.body)) { userNotes = userNotes.filter(x => x.id !== n.id); notesCacheSave(); try { const sb = getSupabaseClient(); if (sb && !(typeof isStitchTestAccount === 'function' && isStitchTestAccount())) sb.from('user_notes').delete().eq('id', n.id).then(function(){}); } catch (e) {} }
          notesView = 'list'; notesOpenId = null;
          const body = notesHost();
          if (body) body.innerHTML = rightPanelNotesHTML();
        }
        function notesTogglePin(){
          const n = userNotes.find(x => x.id === notesOpenId);
          if (!n) return;
          n.pinned = !n.pinned; n.updated_at = new Date().toISOString();
          const b = document.getElementById('note-pin-btn');
          if (b) b.classList.toggle('on', n.pinned);
          notesPersist(n);
        }
        async function notesDelete(){
          const n = userNotes.find(x => x.id === notesOpenId);
          if (!n) return;
          const go = (typeof openAppConfirmModal === 'function') ? null : true;
          if (go === null) {
            if (!window.confirm('Delete this note?')) return;
          }
          clearTimeout(notesSaveTimer); notesSaveTimer = null;
          userNotes = userNotes.filter(x => x.id !== n.id);
          notesCacheSave();
          try {
            const sb = getSupabaseClient();
            if (sb && !(typeof isStitchTestAccount === 'function' && isStitchTestAccount())) await sb.from('user_notes').delete().eq('id', n.id);
          } catch (e) {}
          notesView = 'list'; notesOpenId = null;
          const body = notesHost();
          if (body) body.innerHTML = rightPanelNotesHTML();
        }
        function notesFormat(cmd){
          const el = document.getElementById('note-body');
          if (!el) return;
          el.focus();
          if (cmd === 'check') document.execCommand('insertHTML', false, '<input type="checkbox" class="nt-chk">&nbsp;');
          else document.execCommand(cmd, false, null);
          notesQueueSave();
        }
        function notesBodyClick(e){
          const t = e.target;
          if (t && t.tagName === 'INPUT' && t.type === 'checkbox') {
            if (t.checked) t.setAttribute('checked', ''); else t.removeAttribute('checked');
            notesQueueSave();
          }
        }
        function notesSearchInput(v){
          notesQuery = v || '';
          const list = document.getElementById('notes-list');
          if (list) list.innerHTML = notesListItemsHTML();
        }
        function notesListItemsHTML(){
          const q = notesQuery.trim().toLowerCase();
          const rows = notesSorted().filter(n => !q || n.title.toLowerCase().includes(q) || notesPlain(n.body).toLowerCase().includes(q));
          if (!rows.length) return `<div class="nt-empty">${q ? 'No notes match your search.' : 'No notes yet. Tap New note to write your first one.'}</div>`;
          return `<div class="nt-lab">${q ? 'Results' : 'All notes'} &middot; ${rows.length}</div>` + rows.map(n => {
            const prev = notesPlain(n.body);
            return `<button class="nt-item" onclick="notesOpen('${n.id}')">
              <div class="nt-item-t">${escapeHtml(n.title.trim() || 'Untitled note')}${n.pinned ? `<span class="nt-pin">${notesIcon('pin', 14)}</span>` : ''}</div>
              ${prev ? `<div class="nt-item-p">${escapeHtml(prev.slice(0, 160))}</div>` : ''}
              <div class="nt-item-d">${notesAgo(n.updated_at)}</div>
            </button>`;
          }).join('');
        }
        function rightPanelNotesHTML(){
          if (!userNotesLoaded) loadUserNotes();
          if (notesView === 'editor') {
            const n = userNotes.find(x => x.id === notesOpenId);
            if (n) return `
              <div id="notes-root" class="nt-root">
                <div class="nt-bar">
                  <button class="nt-rb" onclick="notesBack()" aria-label="Back to notes">${notesIcon('back')}</button>
                  <span class="nt-bar-sp"></span>
                  <button id="note-pin-btn" class="nt-rb ${n.pinned ? 'on' : ''}" onclick="notesTogglePin()" aria-label="Pin note">${notesIcon('pin', 17)}</button>
                  <button class="nt-rb" onclick="notesDelete()" aria-label="Delete note">${notesIcon('trash', 17)}</button>
                </div>
                <div class="nt-tools">
                  <button onmousedown="event.preventDefault()" onclick="notesFormat('bold')" aria-label="Bold">${notesIcon('bold', 16)}</button>
                  <button onmousedown="event.preventDefault()" onclick="notesFormat('insertUnorderedList')" aria-label="Bullet list">${notesIcon('list', 16)}</button>
                  <button onmousedown="event.preventDefault()" onclick="notesFormat('check')" aria-label="Checklist item">${notesIcon('check', 16)}</button>
                  <span id="notes-save-state" class="nt-save">${notesIcon('clock', 14)} Saved</span>
                </div>
                <input id="note-title" class="nt-title" value="${escapeHtml(n.title)}" placeholder="Title" oninput="notesQueueSave()" maxlength="140">
                <div id="note-body" class="nt-body" contenteditable="true" data-ph="Start writing..." oninput="notesQueueSave()" onclick="notesBodyClick(event)">${notesClean(n.body)}</div>
              </div>`;
            notesView = 'list'; notesOpenId = null;
          }
          return `
            <div id="notes-root" class="nt-root">
              <div class="nt-search">${notesIcon('search', 17)}<input id="notes-search" value="${escapeHtml(notesQuery)}" oninput="notesSearchInput(this.value)" placeholder="Search notes" autocomplete="off"></div>
              <button class="nt-new" onclick="notesNew()">${notesIcon('plus', 18)} New note</button>
              <div id="notes-list">${notesListItemsHTML()}</div>
            </div>`;
        }

        let notebookNotes = [];
        let notebookDraft = '';
        let notebookExpandedIds = new Set();
        let notebookSelecting = false;
        let notebookSelected = new Set();

        function classPadBodyHTML(prefix){
          return `
            <textarea id="${prefix}-notebook-draft-input" oninput="notebookDraft=this.value" placeholder="${inLectureCall ? 'Jot a quick note for this session...' : 'Jot a quick note...'}" class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-3 resize-none" rows="3">${escapeHtml(notebookDraft)}</textarea>
            <button onclick="addNotebookNote()" class="w-full py-2.5 rounded-full font-medium text-sm text-white mb-5" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Add note</button>
            <div class="flex items-center justify-between mb-3"><div class="font-semibold text-sm text-gray-700">${inLectureCall ? 'Class Pad' : (inExamAnnotate ? 'Annotate' : 'Notebook')}</div><div id="${prefix}-notebook-select-bar">${notebookSelectBarHTML()}</div></div>
            <div id="${prefix}-notebook-notes-list">${notebookNotesHTML()}</div>
            ${inLectureCall ? `
            <div id="${prefix}-classpad-resources-list">${classPadResourcesHTML()}</div>` : ''}`;
        }

        function rightPanelNotebookHTML(){
          return `<div class="p-5">${classPadBodyHTML('desktop')}</div>`;
        }

        function notebookSelectBarHTML(){
          if (!notebookNotes.length) return '';
          if (!notebookSelecting) return `<button onclick="notebookStartSelect()" class="text-xs font-semibold" style="color:${ROYAL};">Select</button>`;
          const n = notebookSelected.size;
          return `<div class="flex items-center gap-3"><button onclick="notebookCancelSelect()" class="text-xs font-semibold text-gray-500">Cancel</button><button onclick="notebookDeleteSelected()" ${n ? '' : 'disabled'} class="text-xs font-semibold" style="color:#e11d48;${n ? '' : 'opacity:.4;'}">Delete${n ? ' (' + n + ')' : ''}</button></div>`;
        }
        function notebookStartSelect(){ notebookSelecting = true; notebookSelected = new Set(); refreshClassPadSurfaces(); }
        function notebookCancelSelect(){ notebookSelecting = false; notebookSelected = new Set(); refreshClassPadSurfaces(); }
        function notebookToggleSelected(id){
          if (notebookSelected.has(id)) notebookSelected.delete(id); else notebookSelected.add(id);
          refreshClassPadSurfaces();
        }
        function notebookDeleteSelected(){
          if (!notebookSelected.size) return;
          notebookNotes = notebookNotes.filter(n => !notebookSelected.has(n.id));
          notebookSelected.forEach(id => notebookExpandedIds.delete(id));
          notebookSelected = new Set();
          notebookSelecting = false;
          refreshClassPadSurfaces();
          saveUserNotes();
        }

        function notebookNotesHTML(){
          if (!notebookNotes.length) return `<div class="text-gray-400 text-sm text-center py-10">Notes you jot down will show up here.</div>`;
          return notebookNotes.map(n => {
            const expanded = notebookExpandedIds.has(n.id);
            return `
            <div onclick="${notebookSelecting ? `notebookToggleSelected('${n.id}')` : `toggleNotebookNote('${n.id}')`}" class="bg-gray-50 rounded-2xl p-4 mb-3 cursor-pointer flex items-start gap-3" style="${notebookSelecting && notebookSelected.has(n.id) ? 'background:rgba(37,99,235,.10);' : ''}">
              ${notebookSelecting ? `<span class="flex items-center justify-center flex-shrink-0" style="width:22px;height:22px;border-radius:50%;margin-top:1px;border:2px solid ${notebookSelected.has(n.id) ? ROYAL : '#b4c0d6'};background:${notebookSelected.has(n.id) ? ROYAL : '#fff'};">${notebookSelected.has(n.id) ? IconBold('check','w-3 h-3 text-white') : ''}</span>` : ''}
              <div class="flex-1 min-w-0">
              <div class="text-sm text-gray-700 mb-2 ${expanded ? '' : 'truncate'}" style="${expanded ? 'white-space:pre-wrap;' : ''}">${escapeHtml(n.text)}</div>
              <div class="flex items-center justify-between">
                <span class="text-[11px] text-gray-400">${n.time}</span>
                ${notebookSelecting ? '' : `<button onclick="event.stopPropagation(); deleteNotebookNote('${n.id}')" class="text-gray-400">${Icon('trash','w-3.5 h-3.5')}</button>`}
              </div>
              </div>
            </div>`;
          }).join('');
        }

        function refreshClassPadSurfaces(){
          ['desktop','lecture'].forEach(prefix => {
            const list = document.getElementById(`${prefix}-notebook-notes-list`);
            if (list) list.innerHTML = notebookNotesHTML();
            const selBar = document.getElementById(`${prefix}-notebook-select-bar`);
            if (selBar) selBar.innerHTML = notebookSelectBarHTML();
            const draft = document.getElementById(`${prefix}-notebook-draft-input`);
            if (draft) draft.value = notebookDraft;
          });
        }

        // ---- Notebook notes (right panel) ----
        function toggleNotebookNote(id){
          if (notebookExpandedIds.has(id)) notebookExpandedIds.delete(id);
          else notebookExpandedIds.add(id);
          refreshClassPadSurfaces();
        }

        function addNotebookNote(){
          const text = notebookDraft.trim();
          if (!text) return;
          const id = 'note-' + Date.now();
          notebookNotes.unshift({ id, text, time: 'Just now' });
          notebookExpandedIds.add(id);
          notebookDraft = '';
          refreshClassPadSurfaces();
          saveUserNotes();
        }

        function deleteNotebookNote(id){
          notebookNotes = notebookNotes.filter(n => n.id !== id);
          notebookExpandedIds.delete(id);
          refreshClassPadSurfaces();
          saveUserNotes();
        }

        let jobPlanNotes = [];
        let jobPlanDraft = '';
        let jobPlanExpandedIds = new Set();

        // ---- Job-plan notes (right panel) ----
        function rightPanelJobPlanHTML(){
          return `
            <div class="p-5">
              <textarea id="jobplan-draft-input" oninput="jobPlanDraft=this.value" placeholder="Jot a tip or note on a job or application..." class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-3 resize-none" rows="3">${escapeHtml(jobPlanDraft)}</textarea>
              <button onclick="addJobPlanNote()" class="w-full py-2.5 rounded-full font-medium text-sm text-white mb-5" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Add note</button>
              <div id="jobplan-notes-list">${jobPlanNotesHTML()}</div>
            </div>`;
        }

        function jobPlanNotesHTML(){
          if (!jobPlanNotes.length) return `<div class="text-gray-400 text-sm text-center py-10">Tips and notes you jot down on jobs will show up here.</div>`;
          return jobPlanNotes.map(n => {
            const expanded = jobPlanExpandedIds.has(n.id);
            return `
            <div onclick="toggleJobPlanNote('${n.id}')" class="bg-gray-50 rounded-2xl p-4 mb-3 cursor-pointer">
              <div class="text-sm text-gray-700 mb-2 ${expanded ? '' : 'truncate'}" style="${expanded ? 'white-space:pre-wrap;' : ''}">${escapeHtml(n.text)}</div>
              <div class="flex items-center justify-between">
                <span class="text-[11px] text-gray-400">${n.time}</span>
                <button onclick="event.stopPropagation(); deleteJobPlanNote('${n.id}')" class="text-gray-400">${Icon('trash','w-3.5 h-3.5')}</button>
              </div>
            </div>`;
          }).join('');
        }

        function toggleJobPlanNote(id){
          if (jobPlanExpandedIds.has(id)) jobPlanExpandedIds.delete(id);
          else jobPlanExpandedIds.add(id);
          const list = document.getElementById('jobplan-notes-list');
          if (list) list.innerHTML = jobPlanNotesHTML();
        }

        function addJobPlanNote(){
          const text = jobPlanDraft.trim();
          if (!text) return;
          const id = 'jplan-' + Date.now();
          jobPlanNotes.unshift({ id, text, time: 'Just now' });
          jobPlanExpandedIds.add(id);
          jobPlanDraft = '';
          const body = document.getElementById('desktop-right-panel-body');
          if (body) body.innerHTML = rightPanelJobPlanHTML();
          saveUserNotes();
        }

        function deleteJobPlanNote(id){
          jobPlanNotes = jobPlanNotes.filter(n => n.id !== id);
          jobPlanExpandedIds.delete(id);
          const list = document.getElementById('jobplan-notes-list');
          if (list) list.innerHTML = jobPlanNotesHTML();
          saveUserNotes();
        }

        async function saveUserNotes(){
          queueSaveUserState();
        }

        async function loadUserNotes(){
          await ensureUserStateLoaded();
        }

        function refreshProfilePostsUI(){
          const postsCountEl = document.getElementById('profile-posts-count-el');
          if (postsCountEl) postsCountEl.textContent = myPostsCount();
          const content = document.getElementById('profile-tab-content');
          if (content && typeof profileTabContent === 'function') {
            content.innerHTML = profileTabContent();
            lastRenderedProfileGridKey = profileTabContentKey();
          }
        }

        function profileTabSwitch(tab){
          if (tab === profileTab) return;
          profileTab = tab;
          const bar = document.getElementById('profile-tabs');
          if (bar) bar.innerHTML = profileTabsHTML();
          const content = document.getElementById('profile-tab-content');
          if (content) {
            content.innerHTML = profileTabContent();
            lastRenderedProfileGridKey = profileTabContentKey();
          }
        }

        // ---- Bio/field editing + profile links ----
        function editField(id, label, value, placeholder){
          return `
            <div class="mb-4">
              <label class="text-sm font-bold text-gray-700 block mb-2">${label}</label>
              <input id="${id}" type="text" value="${value||''}" placeholder="${placeholder||''}" class="w-full text-[15px] border border-gray-200 bg-gray-50 rounded-2xl px-4 py-3" style="outline:none;">
            </div>`;
        }

        function editBioField(id, label, value, placeholder){
          return `
            <div class="mb-4">
              <label class="text-sm font-bold text-gray-700 block mb-2">${label}</label>
              <textarea id="${id}" placeholder="${placeholder||''}" oninput="autoResizeBio(this)" rows="1" class="w-full text-[15px] resize-none overflow-hidden border border-gray-200 bg-gray-50 rounded-2xl px-4 py-3" style="min-height:48px;line-height:1.4;transition:height .12s ease;outline:none;">${value||''}</textarea>
            </div>`;
        }

        function autoResizeBio(el){
          el.style.height = 'auto';
          el.style.height = el.scrollHeight + 'px';
        }

        function normalizeProfileLinkUrl(raw){
          const trimmed = (raw || '').trim();
          if (!trimmed) return '';
          if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
          return 'https://' + trimmed;
        }

        function profileLinkDisplayLabel(url){
          try {
            const u = new URL(url);
            const host = u.hostname.replace(/^www\./, '');
            const path = u.pathname && u.pathname !== '/' ? u.pathname.replace(/\/$/, '') : '';
            return host + path;
          } catch (e) {
            return (url || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
          }
        }

        // Globe: a website. Used beside every link on a profile.
        const PROFILE_LINK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.700 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.700-3.800-9s1.300-6.400 3.800-9z"/></svg>';

        function profileLinksHTML(links, opts){
          const list = Array.isArray(links) ? links.filter(l => l && l.url) : [];
          if (!list.length) return '';
          const align = (opts && opts.center) ? 'justify-center' : '';
          return `<div class="flex flex-wrap gap-2 mb-4 ${align}">${list.map(l => `
            <a href="${escapeForJsAttr(l.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="pf-link">
              ${PROFILE_LINK_ICON}<span>${escapeHtml(profileLinkDisplayLabel(l.url))}</span>
            </a>`).join('')}</div>`;
        }

        function profileLinksEditHTML(){
          const list = Array.isArray(profileData.links) ? profileData.links : [];
          return `
            <div class="flex flex-wrap gap-2 mb-3">
              ${list.map(l => `
                <span class="pf-link">
                  ${PROFILE_LINK_ICON}<span>${escapeHtml(profileLinkDisplayLabel(l.url))}</span>
                  <button type="button" onclick="removeProfileLink('${escapeForJsAttr(l.id)}')" aria-label="Remove link">${Icon('close','w-2.5 h-2.5')}</button>
                </span>`).join('')}
              <button type="button" onclick="toggleAddProfileLinkRow()" class="inline-flex items-center gap-1.5 text-xs font-semibold px-1 py-1.5" style="color:${ROYAL};">${Icon('plus','w-3 h-3')}Add link</button>
            </div>
            ${addProfileLinkRowOpen ? profileLinksAddRowHTML() : ''}`;
        }

        const profileMenuScrollCleanup = { gender: null, pronouns: null };
        function armProfileMenuScrollCloser(scrollEl, isOpen, key, onClose){
          if (profileMenuScrollCleanup[key]) {
            profileMenuScrollCleanup[key]();
            profileMenuScrollCleanup[key] = null;
          }
          if (!isOpen || !scrollEl) return;
          const anchor = scrollEl.scrollTop;
          let armed = false;
          const armTimer = setTimeout(() => { armed = true; }, 300);
          const onScroll = () => {
            if (armed && Math.abs(scrollEl.scrollTop - anchor) > 4) {
              cleanup();
              onClose();
            }
          };
          function cleanup(){
            clearTimeout(armTimer);
            scrollEl.removeEventListener('scroll', onScroll);
            if (profileMenuScrollCleanup[key] === cleanup) profileMenuScrollCleanup[key] = null;
          }
          scrollEl.addEventListener('scroll', onScroll, { passive: true });
          profileMenuScrollCleanup[key] = cleanup;
        }
        function clearProfileMenuScrollListeners(){
          if (profileMenuScrollCleanup.gender) { profileMenuScrollCleanup.gender(); profileMenuScrollCleanup.gender = null; }
          if (profileMenuScrollCleanup.pronouns) { profileMenuScrollCleanup.pronouns(); profileMenuScrollCleanup.pronouns = null; }
        }

        let addProfileLinkRowOpen = false;
        let newProfileLinkValue = '';
        let newProfileLinkError = '';

        function profileLinksAddRowHTML(){
          return `
            <div class="flex items-center gap-2 mb-3">
              <input id="new-profile-link-input" type="text" value="${escapeHtml(newProfileLinkValue)}" oninput="newProfileLinkValue=this.value" placeholder="yourwebsite.com/yourname" class="flex-1 min-w-0 text-[15px] border ${newProfileLinkError ? 'border-red-400' : 'border-gray-200'} bg-gray-50 rounded-2xl px-3 py-2.5" style="outline:none;">
              <button type="button" onclick="addProfileLink()" class="flex-shrink-0 px-3 py-2.5 rounded-full font-semibold text-sm text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Add</button>
            </div>
            ${newProfileLinkError ? `<div class="text-xs font-medium text-red-500 -mt-2 mb-3 px-1">${newProfileLinkError}</div>` : ''}`;
        }

        function toggleAddProfileLinkRow(){
          addProfileLinkRowOpen = !addProfileLinkRowOpen;
          newProfileLinkValue = '';
          newProfileLinkError = '';
          renderEditProfileForm();
          if (addProfileLinkRowOpen) {
            const input = document.getElementById('new-profile-link-input');
            if (input) input.focus();
          }
        }

        function addProfileLink(){
          const url = normalizeProfileLinkUrl(newProfileLinkValue);
          if (!url) { newProfileLinkError = 'Add a link first.'; renderEditProfileForm(); return; }
          try { new URL(url); } catch (e) { newProfileLinkError = "That doesn't look like a valid link."; renderEditProfileForm(); return; }
          if (!Array.isArray(profileData.links)) profileData.links = [];
          profileData.links.push({ id: 'link-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), url });
          newProfileLinkValue = '';
          newProfileLinkError = '';
          addProfileLinkRowOpen = false;
          syncPublicProfile();
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
          renderEditProfileForm();
        }

        function removeProfileLink(id){
          if (!Array.isArray(profileData.links)) return;
          profileData.links = profileData.links.filter(l => l.id !== id);
          syncPublicProfile();
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
          renderEditProfileForm();
        }

        // ---- Full "Edit Profile" modal ----
        function captureEditProfileFieldDraft(){
          const nameEl = document.getElementById('edit-name');
          const usernameEl = document.getElementById('edit-username');
          const bioEl = document.getElementById('edit-bio');
          if (nameEl) profileData.name = nameEl.value;
          if (usernameEl) profileData.username = usernameEl.value;
          if (bioEl) profileData.bio = bioEl.value;
        }

        function renderEditProfileForm(){
          const content = document.getElementById('editProfileModalContent');
          if (!content) return;
          content.innerHTML = editProfileHTML();
          const bio = document.getElementById('edit-bio');
          if (bio) autoResizeBio(bio);
          const modalEl = document.getElementById('editProfileModal');
          armProfileMenuScrollCloser(modalEl, genderMenuOpen, 'gender', () => { genderMenuOpen = false; renderEditProfileForm(); });
          armProfileMenuScrollCloser(modalEl, pronounsMenuOpen, 'pronouns', () => { pronounsMenuOpen = false; renderEditProfileForm(); });
        }

        let genderMenuOpen = false;
        let pronounsMenuOpen = false;
        let editProfileAvatarPickerOpen = false;
        let editUsernameError = '';
        let editNameError = '';

        async function isUsernameTaken(username){
          const clean = (username || '').trim().toLowerCase();
          if (!clean) return false;
          if (clean === (profileData.username || '').trim().toLowerCase()) return false;
          const sb = getSupabaseClient();
          if (!sb) return false; 
          try {
            const user = await getCachedAuthUser();
            const likeSafe = clean.replace(/[\\%_]/g, ch => '\\' + ch);
            let query = sb.from(PUBLIC_PROFILES_TABLE).select('user_id').ilike('username', likeSafe).limit(1);
            if (user) query = query.neq('user_id', user.id);
            const { data, error } = await query;
            if (error) return false; 
            return Array.isArray(data) && data.length > 0;
          } catch (e) {
            return false;
          }
        }

        function normalizeIdentityValue(value){
          return (value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        }
        function isReservedStitchIdentity(value){
          const v = normalizeIdentityValue(value); return v.includes('stitch') || v.includes('stittch');
        }

        function editProfileHTML(){
          const p = profileData;
          // Same broken-image fallback as profilePhotoButtonHTML above: an image that fails to load
          // falls back to the plain silhouette instead of showing a broken-image icon
          const avatarInner = p.photo
            ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(p.photo))}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
               <div class="w-full h-full items-center justify-center" style="display:none;">${avFace(avMe(), 'user', 'w-8 h-8')}</div>`
            : avFace(avMe(), 'user', 'w-8 h-8');
          return `
            <div class="mb-5">
              <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb"><button type="button" onclick="discardEditProfileChanges()">Profile</button><i>|</i><b>Edit Profile</b></div></div>
              <div class="ep-mhdr flex items-center gap-3 pb-1">
                <button onclick="discardEditProfileChanges()" class="flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="font-semibold text-lg font-display grad-text text-left">Edit Profile</div>
              </div>
              <div class="text-sm text-gray-500 text-left mt-1">Update how your profile appears on Stittch.</div>
            </div>
            <div class="flex items-center gap-4 mb-5">
              <button onclick="viewProfilePhoto()" class="relative w-20 h-20 flex-shrink-0">
                <div class="ph-av w-20 h-20 rounded-full overflow-hidden flex items-center justify-center" style="color:${NAVY};background:rgba(10,37,64,0.14);">${avatarInner}</div>
              </button>
              <div class="flex flex-col items-start gap-1">
                <button onclick="triggerProfilePhotoUpload()" class="text-sm font-semibold" style="color:${ROYAL}">Upload picture</button>
                ${p.photo ? `<button onclick="deleteProfilePicture()" class="text-sm font-semibold text-red-500">Delete profile picture</button>` : ''}
                <div class="text-sm text-gray-500">${p.photo ? 'Tap your photo to view it' : 'No profile photo added yet'}</div>
              </div>
            </div>

            <div class="mb-4">
              <label class="text-sm font-bold text-gray-700 block mb-2">Full name</label>
              <input id="edit-name" type="text" value="${escapeHtml(p.name||'')}" oninput="onEditNameInput()" class="w-full text-[15px] border ${editNameError ? 'border-red-400' : 'border-gray-200'} bg-gray-50 rounded-2xl px-4 py-3" style="outline:none;">
              ${editNameError ? `<div class="text-xs font-medium text-red-500 mt-1.5 px-1">${editNameError}</div>` : ''}
            </div>
            <div class="mb-4">
              <label class="text-sm font-bold text-gray-700 block mb-2">Username</label>
              <input id="edit-username" type="text" value="${escapeHtml(p.username||'')}" oninput="onEditUsernameInput()" class="w-full text-[15px] border ${editUsernameError ? 'border-red-400' : 'border-gray-200'} bg-gray-50 rounded-2xl px-4 py-3" style="outline:none;">
              ${editUsernameError ? `<div class="text-xs font-medium text-red-500 mt-1.5 px-1">${editUsernameError}</div>` : ''}
            </div>

            ${editBioField('edit-bio','Bio', p.bio, 'Write something about yourself')}

            <div class="mb-5">
              <label class="text-sm font-bold text-gray-700 block mb-2">Links</label>
              ${profileLinksEditHTML()}
            </div>

            <div class="flex gap-3">
              <button id="edit-profile-cancel-btn" onclick="cancelEditProfileWithSpinner()" class="sheet-pill flex-1 py-3 rounded-2xl text-sm flex items-center justify-center gap-2">Cancel</button>
              <button id="edit-profile-save-btn" onclick="saveEditProfile()" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm flex items-center justify-center gap-2" style="white-space:nowrap;">Save Changes</button>
            </div>`;
        }

        let editProfileSnapshot = null;
        let editProfilePendingPhotoDelete = false;

        function snapshotProfileForEdit(){
          return {
            name: profileData.name,
            username: profileData.username,
            bio: profileData.bio,
            photo: profileData.photo,
            pronouns: profileData.pronouns,
            gender: profileData.gender,
            links: Array.isArray(profileData.links) ? profileData.links.slice() : profileData.links,
          };
        }

        function openEditProfileModal(){
          genderMenuOpen = false;
          pronounsMenuOpen = false;
          clearProfileMenuScrollListeners();
          editUsernameError = '';
          editNameError = '';
          editProfileAvatarPickerOpen = false;
          editProfilePendingPhotoDelete = false;
          editProfileSnapshot = snapshotProfileForEdit();
          renderEditProfileForm();
          const modal = document.getElementById('editProfileModal');
          if (modal) modal.classList.remove('hidden');
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => discardEditProfileChanges(fromPopState));
        }

        let cancellingEditProfile = false;
        function cancelEditProfileWithSpinner(){
          if (cancellingEditProfile) return;
          cancellingEditProfile = true;
          const btn = document.getElementById('edit-profile-cancel-btn');
          const save = document.getElementById('edit-profile-save-btn');
          if (save) { save.disabled = true; save.style.pointerEvents = 'none'; save.style.opacity = '0.7'; }
          if (btn) {
            btn.disabled = true;
            btn.style.pointerEvents = 'none';
            btn.innerHTML = `<span style="width:15px;height:15px;border-radius:50%;border:2px solid rgba(10,37,64,0.25);border-top-color:${NAVY};animation:classroom-spin .7s linear infinite;flex-shrink:0;"></span>Cancel`;
          }
          setTimeout(function(){
            cancellingEditProfile = false;
            discardEditProfileChanges();
          }, 2000);
        }

        async function discardEditProfileChanges(fromPopState){
          if (pendingProfilePhotoUpload) { await pendingProfilePhotoUpload; pendingProfilePhotoUpload = null; }
          // Whether the photo actually changed while this modal was open
          const photoChanged = !!editProfileSnapshot && profileData.photo !== editProfileSnapshot.photo;
          const hadPendingDelete = editProfilePendingPhotoDelete;
          if (editProfileSnapshot) {
            profileData.name = editProfileSnapshot.name;
            profileData.username = editProfileSnapshot.username;
            profileData.bio = editProfileSnapshot.bio;
            // profileData.photo intentionally left alone -- see note above.
            profileData.pronouns = editProfileSnapshot.pronouns;
            profileData.gender = editProfileSnapshot.gender;
            profileData.links = editProfileSnapshot.links;
          }
          if (hadPendingDelete) deleteProfilePhotoFromStorage();
          editProfileSnapshot = null;
          editProfilePendingPhotoDelete = false;
          if (photoChanged || hadPendingDelete) {
            queueSaveUserState();
            syncPublicProfile();
            refreshProfilePhotoEverywhere();
          }
          closeEditProfileModal(fromPopState);
        }

        function closeEditProfileModal(fromPopState){
          const modal = document.getElementById('editProfileModal');
          if (modal) modal.classList.add('hidden');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
          const content = document.getElementById('editProfileModalContent');
          if (content) content.innerHTML = '';
          genderMenuOpen = false;
          pronounsMenuOpen = false;
          clearProfileMenuScrollListeners();
          editUsernameError = '';
          editNameError = '';
          editProfileAvatarPickerOpen = false;
        }

        // ---- Profile photo viewing, upload, and cropping ----
        function viewProfilePhoto(url, name){
          const src = url || profileData.photo;
          if (!src) return;
          const img = document.getElementById('profilePhotoViewerImg');
          if (img) img.src = src;
          const nameEl = document.getElementById('profilePhotoViewerName');
          if (nameEl) nameEl.textContent = name || profileData.name || '';
          const modal = document.getElementById('profilePhotoViewerModal');
          if (modal) modal.classList.remove('hidden');
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeProfilePhotoViewer(fromPopState));
        }

        function closeProfilePhotoViewer(fromPopState){
          const modal = document.getElementById('profilePhotoViewerModal');
          if (modal) modal.classList.add('hidden');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }

        function triggerProfilePhotoUpload(){
          const input = document.getElementById('profile-photo-input');
          if (input) input.click();
        }

        function handleProfilePhotoSelected(e){
          const file = e.target.files && e.target.files[0];
          e.target.value = ''; 
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(ev){ openPhotoCropModal(ev.target.result); };
          reader.readAsDataURL(file);
        }

        let profilePhotoCropper = null;

        function openPhotoCropModal(dataUrl){
          const modal = document.getElementById('photoCropModal');
          const img = document.getElementById('cropperImage');
          if (!modal || !img) return;
          modal.classList.remove('hidden');
          const slider = document.getElementById('cropZoomSlider');
          if (slider) slider.value = 0;
          img.src = dataUrl;
          const start = () => {
            if (profilePhotoCropper) { profilePhotoCropper.destroy(); profilePhotoCropper = null; }
            profilePhotoCropper = new Cropper(img, {
              aspectRatio: 1,
              viewMode: 1,
              dragMode: 'move',
              autoCropArea: 1,
              cropBoxMovable: false,
              cropBoxResizable: false,
              toggleDragModeOnDblclick: false,
              background: false,
              guides: false,
              center: false,
              highlight: false,
            });
          };
          if (img.complete) start(); else img.onload = start;
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closePhotoCropModal(fromPopState));
        }

        function closePhotoCropModal(fromPopState){
          const modal = document.getElementById('photoCropModal');
          if (modal) modal.classList.add('hidden');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
          if (profilePhotoCropper) { profilePhotoCropper.destroy(); profilePhotoCropper = null; }
          const img = document.getElementById('cropperImage');
          if (img) img.src = '';
        }

        function cancelPhotoCrop(){
          closePhotoCropModal();
        }

        function onCropZoomInput(value){
          if (!profilePhotoCropper) return;
          const ratio = 1 + (Number(value) / 100) * 2;
          profilePhotoCropper.zoomTo(ratio);
        }

        function refreshProfilePhotoEverywhere(){
          updateNavProfileIcon();
          const editModal = document.getElementById('editProfileModal');
          if (editModal && !editModal.classList.contains('hidden')) renderEditProfileForm();
          if (currentTab === 0) renderFeed();
          else if (currentTab === 4) renderProfile();
          // A name/photo edit made while sitting on some other tab (e.g. Classroom, Messaging, Jobs)
          // previously only reached whichever tab was live above
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
        }

        // Tracks the in-flight upload started by confirmPhotoCrop below, so
        // saveEditProfile/discardEditProfileChanges can wait for it instead of racing it --
        let pendingProfilePhotoUpload = null;

        function confirmPhotoCrop(){
          if (!profilePhotoCropper) { closePhotoCropModal(); return; }
          const canvas = profilePhotoCropper.getCroppedCanvas({
            width: 640, height: 640, imageSmoothingQuality: 'high',
          });
          if (!canvas) { closePhotoCropModal(); return; }
          const previousPhoto = profileData.photo;
          const previousCleared = profileData.photoCleared;
          const previewDataUrl = canvas.toDataURL('image/jpeg', 0.9);
          profileData.photo = previewDataUrl;
          profileData.photoCleared = false;
          // A new photo replaces any earlier "delete my picture" in this same edit session
          editProfilePendingPhotoDelete = false;
          closePhotoCropModal();
          renderEditProfileForm();
          pendingProfilePhotoUpload = new Promise(resolve => {
            canvas.toBlob(blob => {
              if (!blob) { resolve(); return; }
              uploadProfilePhotoToStorage(blob).then(remoteUrl => {
                if (profileData.photo !== previewDataUrl) { resolve(); return; }
                if (!remoteUrl) {
                  // Upload failed
                  profileData.photo = previousPhoto;
                  profileData.photoCleared = previousCleared;
                  const editModalFailed = document.getElementById('editProfileModal');
                  if (editModalFailed && !editModalFailed.classList.contains('hidden')) renderEditProfileForm();
                  else refreshProfilePhotoEverywhere();
                  if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't upload your new profile picture. Check your connection and try again.");
                  resolve();
                  return;
                }
                profileData.photo = remoteUrl;
                profileData.photoCleared = false;
                editProfilePendingPhotoDelete = false;
                profileData.updatedAt = Date.now();
                const editModal = document.getElementById('editProfileModal');
                const stillStaging = editModal && !editModal.classList.contains('hidden') && editProfileSnapshot;
                if (stillStaging) {
                  renderEditProfileForm();
                } else {
                  refreshProfilePhotoEverywhere();
                  queueSaveUserState();
                  syncPublicProfile();
                }
                resolve();
              }).catch(() => { resolve(); });
            }, 'image/jpeg', 0.9);
          });
        }

        function deleteProfilePicture(){
          if (!profileData.photo) return;
          openAppConfirmModal('Delete your profile picture?', '', 'Delete', function(){
            profileData.photo = null;
            profileData.photoCleared = true;
            profileData.updatedAt = Date.now();
            editProfilePendingPhotoDelete = true;
            renderEditProfileForm();
          });
        }

        function toggleEditProfileAvatarPicker(){
          captureEditProfileFieldDraft();
          editProfileAvatarPickerOpen = !editProfileAvatarPickerOpen;
          renderEditProfileForm();
        }

        function selectEditProfileAvatar(src){
          profileData.photo = src;
          profileData.photoCleared = false;
          profileData.updatedAt = Date.now();
          editProfilePendingPhotoDelete = false;
          editProfileAvatarPickerOpen = false;
          renderEditProfileForm();
        }

        // ---- Gender/pronouns pickers + username/name validation ----
        function toggleGenderMenu(){
          captureEditProfileFieldDraft();
          genderMenuOpen = !genderMenuOpen;
          renderEditProfileForm();
        }

        function setGender(g){
          captureEditProfileFieldDraft();
          profileData.gender = g;
          genderMenuOpen = false;
          renderEditProfileForm();
        }

        function togglePronounsMenu(){
          captureEditProfileFieldDraft();
          pronounsMenuOpen = !pronounsMenuOpen;
          renderEditProfileForm();
        }

        function setPronouns(v){
          captureEditProfileFieldDraft();
          profileData.pronouns = v;
          pronounsMenuOpen = false;
          renderEditProfileForm();
        }

        const USERNAME_ALLOWED_RE = /[^A-Za-z0-9._]/g;
        const USERNAME_INVALID_RE = /[^A-Za-z0-9._]/;

        function updateEditFieldErrorUI(el, message){
          if (!el) return;
          el.classList.toggle('border-red-400', !!message);
          el.classList.toggle('border-gray-200', !message);
          let errEl = el.parentElement ? el.parentElement.querySelector('.text-red-500') : null;
          if (message) {
            if (!errEl) {
              errEl = document.createElement('div');
              errEl.className = 'text-xs font-medium text-red-500 mt-1.5 px-1';
              el.parentElement.appendChild(errEl);
            }
            errEl.textContent = message;
          } else if (errEl) {
            errEl.remove();
          }
        }

        const RESERVED_STITCH_IDENTITY_MESSAGE = '"Stittch" is reserved and can\'t be used as your username.';
        const RESERVED_STITCH_NAME_MESSAGE = '"Stittch" is reserved and can\'t be used as your name.';

        function onEditUsernameInput(){
          const el = document.getElementById('edit-username');
          if (el) {
            const cleaned = el.value.replace(USERNAME_ALLOWED_RE, '');
            if (cleaned !== el.value) {
              const pos = el.selectionStart - (el.value.length - cleaned.length);
              el.value = cleaned;
              if (el.setSelectionRange) el.setSelectionRange(pos, pos);
            }
          }
          if (el && isReservedStitchIdentity(el.value)) {
            el.value = '';
            editUsernameError = RESERVED_STITCH_IDENTITY_MESSAGE;
          } else {
            editUsernameError = '';
          }
          updateEditFieldErrorUI(el, editUsernameError);
        }

        function onEditNameInput(){
          const el = document.getElementById('edit-name');
          if (el && isReservedStitchIdentity(el.value)) {
            el.value = '';
            editNameError = RESERVED_STITCH_NAME_MESSAGE;
          } else {
            editNameError = '';
          }
          updateEditFieldErrorUI(el, editNameError);
        }

        let savingEditProfile = false;

        // Toggles the Save Changes button's spinner/disabled state by mutating that one button
        // directly, instead of re-rendering the whole edit-profile form (renderEditProfileForm)
        function setSavingEditProfileUI(saving){
          savingEditProfile = saving;
          const btn = document.getElementById('edit-profile-save-btn');
          if (!btn) return;
          btn.disabled = saving;
          btn.style.opacity = saving ? '0.7' : '';
          btn.style.pointerEvents = saving ? 'none' : '';
          btn.innerHTML = saving
            ? `<span style="width:15px;height:15px;border-radius:50%;border:2px solid rgba(10,37,64,0.25);border-top-color:${NAVY};animation:classroom-spin .7s linear infinite;flex-shrink:0;"></span>Updating`
            : 'Save Changes';
        }

        // After editing your own profile, your existing posts/comments on this device should show
        // the new name straight away (other people get it live through the public_profiles feed)
        function applyOwnProfileToLocalPosts(){
          try {
            if (typeof feedPosts === 'undefined') return;
            const uid = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
            feedPosts.forEach(post => {
              if (post.mine && profileData.name) post.name = profileData.name;
              if (Array.isArray(post.commentsList)) post.commentsList.forEach(c => {
                if (c && uid && c.userId === uid) { if (profileData.name && c.name !== 'You') c.name = profileData.name; c.photo = profileData.photo || null; }
              });
            });
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
            if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof renderFeed === 'function') renderFeed();
          } catch (e) {}
        }

        async function saveEditProfile(){
          if (savingEditProfile) return;
          const nameEl = document.getElementById('edit-name');
          const usernameEl = document.getElementById('edit-username');
          const bioEl = document.getElementById('edit-bio');
          const newName = nameEl ? nameEl.value.trim() : profileData.name;
          const newUsername = usernameEl ? usernameEl.value.trim() : profileData.username;
          const newBio = bioEl ? bioEl.value.trim() : profileData.bio;
          editNameError = '';
          editUsernameError = '';
          let hasError = false;
          if (newName && isReservedStitchIdentity(newName)){
            editNameError = '"Stittch" is reserved and can\'t be used as your name.';
            hasError = true;
          }
          if (newUsername && isReservedStitchIdentity(newUsername)){
            editUsernameError = '"Stittch" is reserved and can\'t be used as your username.';
            hasError = true;
          } else if (newUsername && USERNAME_INVALID_RE.test(newUsername)){
            editUsernameError = 'Usernames can only contain letters, numbers, periods, and underscores.';
            hasError = true;
          }
          if (hasError){
            renderEditProfileForm();
            return;
          }
          // Everything past this point can involve a network round-trip (an in-progress photo
          // upload, checking username availability)
          setSavingEditProfileUI(true);
          const savingStartedAt = Date.now();
          const MIN_SAVING_SPINNER_MS = 500;
          try {
            if (pendingProfilePhotoUpload) { await pendingProfilePhotoUpload; pendingProfilePhotoUpload = null; }
            if (newUsername) {
              const taken = await isUsernameTaken(newUsername);
              if (taken) {
                editUsernameError = 'That username is already taken. Please choose another.';
                setSavingEditProfileUI(false);
                renderEditProfileForm();
                return;
              }
            }
            const elapsed = Date.now() - savingStartedAt;
            if (elapsed < MIN_SAVING_SPINNER_MS) await new Promise(r => setTimeout(r, MIN_SAVING_SPINNER_MS - elapsed));
            const previousUsername = profileData.username;
            profileData.name = newName || profileData.name;
            profileData.username = newUsername || profileData.username;
            profileData.bio = newBio;
            profileData.updatedAt = Date.now();
            if (editProfilePendingPhotoDelete) {
              deleteProfilePhotoFromStorage();
              editProfilePendingPhotoDelete = false;
            }
            // Await the actual DB write before declaring success: the earlier isUsernameTaken check is
            // only a courtesy check-then-act, not a guarantee
            const syncResult = await syncPublicProfile();
            if (!syncResult.ok && syncResult.usernameConflict) {
              profileData.username = previousUsername;
              editUsernameError = 'That username is already taken. Please choose another.';
              setSavingEditProfileUI(false);
              renderEditProfileForm();
              return;
            }
            editProfileSnapshot = null;
            queueSaveUserState();
            closeEditProfileModal();
            refreshProfilePhotoEverywhere();
            applyOwnProfileToLocalPosts();
          } finally {
            savingEditProfile = false;
          }
        }

        function autoSaveEditProfileDraft(){
          const modal = document.getElementById('editProfileModal');
          if (!modal || modal.classList.contains('hidden')) return;
          const nameEl = document.getElementById('edit-name');
          const usernameEl = document.getElementById('edit-username');
          const bioEl = document.getElementById('edit-bio');
          if (nameEl && !isReservedStitchIdentity(nameEl.value.trim())) {
            profileData.name = nameEl.value.trim() || profileData.name;
          }
          if (usernameEl && !isReservedStitchIdentity(usernameEl.value.trim())) {
            profileData.username = usernameEl.value.trim() || profileData.username;
          }
          if (bioEl) profileData.bio = bioEl.value.trim();
          profileData.updatedAt = Date.now();
          if (editProfilePendingPhotoDelete) {
            deleteProfilePhotoFromStorage();
            editProfilePendingPhotoDelete = false;
          }
          editProfileSnapshot = null;
          queueSaveUserState();
          syncPublicProfile();
          closeEditProfileModal();
          refreshProfilePhotoEverywhere();
        }

        // ---- Settings list rows (used by the profile menu) ----
        function settingsRow(icon, label, sub, onclick, danger, hideArrow, id){
          return `
            <button ${id ? `id="${id}"` : ''} onclick="${onclick}" class="w-full flex items-center gap-3 py-3 text-left">
              <div class="w-9 h-9 flex items-center justify-center ${danger ? 'text-red-500' : 'text-[#1e90ff]'} flex-shrink-0">${Icon(icon,'w-4 h-4')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] ${danger ? 'text-red-500 font-medium' : 'text-gray-900'}">${label}</div>
                ${sub ? `<div class="text-xs text-gray-400 mt-0.5">${sub}</div>` : ''}
              </div>
              ${hideArrow ? '' : `<div class="flex-shrink-0" style="color:${NAVY}">${RowArrow('w-4 h-4')}</div>`}
            </button>`;
        }

        function settingsSection(title, rowsHtml){
          return `
            <div class="mb-5">
              <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">${title}</div>
              <div class="rounded-2xl divide-y px-4" style="border:1px solid rgba(30,144,255,0.09);background-image:linear-gradient(rgba(30,144,255,0.09),rgba(30,144,255,0.09));background-color:#ffffff;">${rowsHtml}</div>
            </div>`;
        }

        function settingsToggleRow(icon, label, sub, checked, onclick){
          return `
            <div class="w-full flex items-center gap-3 py-3">
              <div class="w-9 h-9 flex items-center justify-center text-[#1e90ff] flex-shrink-0">${Icon(icon,'w-4 h-4')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] text-gray-900">${label}</div>
                ${sub ? `<div class="text-xs text-gray-400 mt-0.5">${sub}</div>` : ''}
              </div>
              <button onclick="${onclick}" class="relative flex-shrink-0" style="width:44px;height:24px;border-radius:9999px;border:1px solid ${checked ? 'transparent' : '#d1d5db'};background:${checked ? `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` : '#e5e7eb'};box-shadow:inset 0 1px 2px rgba(0,0,0,0.08);transition:background .15s ease;">
                <span data-sw="${checked ? 1 : 0}" data-swx="20" style="position:absolute;top:1px;left:1px;width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.35);transform:translateX(${checked ? '20px' : '0'});transition:transform .5s cubic-bezier(.34,1.56,.64,1);"></span>
              </button>
            </div>`;
        }

        function dangerZoneSection(rowsHtml){
          return `
            <div class="mb-3">
              <div class="text-xs font-semibold text-red-500 uppercase tracking-wide mb-2 flex items-center gap-1">${Icon('alertTriangle','w-3.5 h-3.5')} Danger zone</div>
              <div class="rounded-2xl border border-red-100 divide-y divide-red-100 px-4" style="background-image:linear-gradient(135deg, rgba(220,38,38,0.16) 0%, rgba(220,38,38,0.03) 100%);">${rowsHtml}</div>
            </div>`;
        }

        // ---- Profile QR code (generate/share/download) ----
        function profileQRLink(){
          return `${window.location.origin}/u/${encodeURIComponent(profileData.username || '')}`;
        }


        // ---- Styled QR codes: eight looks, one is assigned to each person from their username ----
        const STITCH_QR_STYLES = [
          { name: 'Rounded dots', shape: 'dots', fg: '#3d4a5c', bg: '#ffffff', frame: '#3d4a5c' },
          { name: 'Classic squares', shape: 'square', fg: '#141414', bg: '#ffffff' },
          { name: 'Circles', shape: 'circles', fg: '#141e46', bg: '#ffffff' },
          { name: 'Fluid', shape: 'fluid', fg: '#3d4a5c', bg: '#ffffff', frame: '#3d4a5c' },
          { name: 'Blue gradient', shape: 'dots', fg: '#1e90ff', grad: ['#1e90ff', '#2846c8'], bg: '#ffffff', frame: '#4169e1' },
          { name: 'Dark', shape: 'dots', fg: '#ffffff', bg: '#121212', frame: '#ffffff' },
          { name: 'Bars', shape: 'bars', fg: '#141e46', bg: '#ffffff' },
          { name: 'Soft green', shape: 'soft', fg: '#168c5a', bg: '#ffffff', frame: '#168c5a' }
        ];

        // Same person always gets the same look (a hash of the username picks one of the eight)
        function qrStyleIndex(key){
          const s = String(key || '').trim().toLowerCase().replace(/^@/, '');
          let h = 2166136261;
          for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          return (h >>> 0) % STITCH_QR_STYLES.length;
        }

        // Dark/light module grid from the QR library
        function qrModuleRows(link){
          const holder = document.createElement('div');
          const q = new QRCode(holder, { text: link, width: 64, height: 64, correctLevel: QRCode.CorrectLevel.H });
          const m = q && q._oQRCode;
          if (!m || !m.getModuleCount) return null;
          const n = m.getModuleCount(), rows = [];
          for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(!!m.isDark(r, c)); rows.push(row); }
          return rows;
        }

        // Draws one styled QR onto a new square canvas (size in pixels)
        function drawStyledQR(rows, size, def, squareCard){
          const cv = document.createElement('canvas'); cv.width = cv.height = size;
          const ctx = cv.getContext('2d'), n = rows.length;
          const on = (r, c) => r >= 0 && c >= 0 && r < n && c < n && rows[r][c];
          const isFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
          const rr = (x, y, w, h, rad) => {
            const R = Array.isArray(rad) ? rad : [rad, rad, rad, rad];
            const k = Math.min(w, h) / 2; const [a, b, c, d] = R.map(v => Math.min(v, k));
            ctx.beginPath(); ctx.moveTo(x + a, y); ctx.lineTo(x + w - b, y); ctx.arcTo(x + w, y, x + w, y + b, b || 0.0001);
            ctx.lineTo(x + w, y + h - c); ctx.arcTo(x + w, y + h, x + w - c, y + h, c || 0.0001);
            ctx.lineTo(x + d, y + h); ctx.arcTo(x, y + h, x, y + h - d, d || 0.0001);
            ctx.lineTo(x, y + a); ctx.arcTo(x, y, x + a, y, a || 0.0001); ctx.closePath();
          };
          // card
          ctx.fillStyle = def.bg; rr(0, 0, size, size, squareCard ? 0 : size * 0.06); ctx.fill();
          // dark-mode on-screen card (squareCard) hugs the code with a slim margin; the light card keeps its frame
          const pad = size * (def.frame ? 0.17 : (squareCard ? 0.055 : 0.11)), m = (size - 2 * pad) / n;
          let paint = def.fg;
          if (def.grad) { const g = ctx.createLinearGradient(0, 0, 0, size); g.addColorStop(0, def.grad[0]); g.addColorStop(1, def.grad[1]); paint = g; }
          ctx.fillStyle = paint;
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            if (!rows[r][c] || isFinder(r, c)) continue;
            const x = pad + c * m, y = pad + r * m;
            if (def.shape === 'dots') { const g = m * 0.06; rr(x + g, y + g, m - 2 * g, m - 2 * g, m * 0.42); ctx.fill(); }
            else if (def.shape === 'circles') { const g = m * 0.03; ctx.beginPath(); ctx.arc(x + m / 2, y + m / 2, m / 2 - g, 0, Math.PI * 2); ctx.fill(); }
            else if (def.shape === 'square') { ctx.fillRect(x, y, m, m); }
            else if (def.shape === 'soft') { const g = m * 0.07; rr(x + g, y + g, m - 2 * g, m - 2 * g, m * 0.22); ctx.fill(); }
            else if (def.shape === 'bars') {
              const up = on(r - 1, c), dn = on(r + 1, c), x0 = x + m * 0.22, w = m * 0.56, t = up ? 0 : m * 0.28, b = dn ? 0 : m * 0.28;
              rr(x0, y, w, m, [t, t, b, b]); ctx.fill();
            } else if (def.shape === 'fluid') {
              const t = on(r - 1, c), b = on(r + 1, c), l = on(r, c - 1), rt = on(r, c + 1), R = m * 0.48;
              rr(x, y, m, m, [(t || l) ? 0 : R, (t || rt) ? 0 : R, (b || rt) ? 0 : R, (b || l) ? 0 : R]); ctx.fill();
            }
          }
          // the three corner marks
          [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r0, c0]) => {
            const x = pad + c0 * m, y = pad + r0 * m;
            let o, i1, i2;
            if (def.shape === 'circles') {
              ctx.fillStyle = paint; ctx.beginPath(); ctx.arc(x + 3.5 * m, y + 3.5 * m, 3.5 * m, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = def.bg; ctx.beginPath(); ctx.arc(x + 3.5 * m, y + 3.5 * m, 2.5 * m, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = paint; ctx.beginPath(); ctx.arc(x + 3.5 * m, y + 3.5 * m, 1.5 * m, 0, Math.PI * 2); ctx.fill();
              return;
            }
            if (def.shape === 'square') { o = 0; i1 = 0; i2 = 0; } else if (def.shape === 'soft') { o = 1.3; i1 = 0.6; i2 = 0.1; } else { o = 2.3; i1 = 1.6; i2 = 1.1; }
            ctx.fillStyle = paint; rr(x, y, 7 * m, 7 * m, o * m); ctx.fill();
            ctx.fillStyle = def.bg; rr(x + m, y + m, 5 * m, 5 * m, i1 * m); ctx.fill();
            ctx.fillStyle = paint; rr(x + 2 * m, y + 2 * m, 3 * m, 3 * m, i2 * m); ctx.fill();
          });
          // scan-frame corner brackets
          if (def.frame) {
            const L = size * 0.15, w = size * 0.034, o = size * 0.04;
            ctx.strokeStyle = def.frame; ctx.fillStyle = def.frame; ctx.lineWidth = w; ctx.lineCap = 'round';
            [[o, o, 1, 1], [size - o, o, -1, 1], [o, size - o, 1, -1], [size - o, size - o, -1, -1]].forEach(([sx, sy, dx, dy]) => {
              ctx.beginPath(); ctx.moveTo(sx + dx * L, sy); ctx.lineTo(sx, sy); ctx.lineTo(sx, sy + dy * L); ctx.stroke();
            });
          }
          return cv;
        }

        // Styled QR canvas for a link; the look comes from the person's username
        function makeStyledQRCanvas(link, key, size, onScreenDark){
          const rows = qrModuleRows(link);
          if (!rows) throw new Error('qr');
          const def = STITCH_QR_STYLES[qrStyleIndex(key)];
          // On screen in dark mode the card gets a big squircle shape (done in CSS), so no corner brackets
          if (onScreenDark) return drawStyledQR(rows, size || 768, Object.assign({}, def, { frame: null }), true);
          return drawStyledQR(rows, size || 768, def);
        }

        // Puts the styled QR on screen in place of the loading skeleton
        function renderStyledQRInto(el, link, key){
          const dark = document.body.classList.contains('dark-mode');
          const cv = makeStyledQRCanvas(link, key, 768, dark);
          cv.style.cssText = 'width:100%;height:100%;display:block;border-radius:18px;';
          if (dark) cv.classList.add('qr-card-squircle');
          Array.from(el.querySelectorAll('canvas, table, img:not([data-qr-logo]), .qr-skel')).forEach(n => n.remove());
          el.appendChild(cv);
          return cv;
        }

        // ---- Shared QR card (profile + someone else's profile): theme-aware, names in Colmeak ----
        function qrTheme(){
          const dark = document.body.classList.contains('dark-mode');
          return dark
            ? { dark: true, page: '#121212', card: '#1e1e1e', border: '#2b2b2b', mod: '#1e90ff', light: '#121212', text: '#ffffff', sub: '#9ca3af', bar: '#1e1e1e' }
            : { dark: false, page: '#ffffff', card: '#ffffff', border: '#e6eaf3', mod: NAVY, light: '#ffffff', text: NAVY, sub: '#6b7280', bar: '#ffffff' };
        }

        // Action pills: the same pill spec as Back / Continue (flow-pill). Share is the one primary action,
        // Copy link and Save image are white pills with grey icons. Labels never change width (nowrap, fixed cells).
        const QR_PILL_PATHS = {
          send: '<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>',
          link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
          download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'
        };
        function qrPillHTML(kind, icon, label, onclick, primary){
          return `
            <button type="button" data-qr="${kind}" onclick="${onclick}" class="flow-pill qr-pill ${primary ? 'flow-pill-go qr-share' : 'flow-pill-back'}">
              <span class="qr-lbl">${label}</span>
            </button>`;
        }

        // Short confirmation inside the pill itself ("Link copied", "Saved"), then it goes back
        function qrFlash(kind, text){
          document.querySelectorAll('.qr-pill[data-qr="' + kind + '"]').forEach(btn => {
            const l = btn.querySelector('.qr-lbl'); if (!l) return;
            const orig = l.dataset.o || l.textContent; l.dataset.o = orig; l.textContent = text;
            clearTimeout(btn._qt); btn._qt = setTimeout(() => { l.textContent = orig; }, 1600);
          });
        }

        // Friendly error with a retry pill when the QR library is not available
        function qrFail(el, retryCall){
          if (!el || el.querySelector('.qr-fail')) return;
          const sk = el.querySelector('.qr-skel'); if (sk) sk.remove();
          el.insertAdjacentHTML('beforeend', `<div class="qr-fail"><div>We could not make the QR code.<br>Check your connection and try again.</div><button type="button" class="flow-pill flow-pill-go" onclick="qrRetry('${retryCall}')">Try again</button></div>`);
        }

        // Retry: load the QR library if it never arrived, then build the code again
        function qrRetry(initFn){
          const run = () => { try { window[initFn](); } catch (e) {} };
          if (typeof QRCode !== 'undefined') { run(); return; }
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
          s.onload = run;
          document.head.appendChild(s);
        }

        function qrScreenHTML(codeId, photoHTML, label, shareFn, copyFn, downloadFn){
          const t = qrTheme();
          const mine = codeId === 'profile-qr-code';
          const title = 'Share profile';
          const hint = mine ? 'Anyone can scan this to open<br>your profile on Stittch' : 'Scan this to open<br>this profile on Stittch';
          return `
            <div class="flex-1 flex flex-col overflow-y-auto" style="background:${t.page};">
              ${overlayHeader(title, '20px', null, null, { close: true, deskCrumb: [['Profile', 'overlayGoBack()'], [title]] })}
              <div class="flex-1 flex flex-col items-center px-6" style="padding-top:44px;">
                <div id="${codeId}" role="img" aria-label="${mine ? 'Your Stittch profile QR code' : 'Stittch profile QR code'}" class="relative flex items-center justify-center" style="width:288px;height:288px;max-width:100%;margin:0 auto;">
                  <div class="qr-skel skel-shimmer" aria-hidden="true"></div>
                  
                </div>
                <div class="qr-name text-center" style="color:${t.text};margin-top:30px;">${label}</div>
                <div class="text-[13px] mt-2 text-center" style="color:${t.sub};line-height:1.5;">${hint}</div>
                <div class="flex-1" style="min-height:24px;"></div>
                <div class="qr-pills">
                  ${qrPillHTML('copy','link','Copy link',copyFn,false)}
                  ${qrPillHTML('share','send','Share',shareFn,true)}
                </div>
              </div>
            </div>`;
        }

        // Pictures that leave the app (share / download) are always the light version
        function qrExportTheme(){ return { card: '#ffffff', text: NAVY, mod: NAVY, light: '#ffffff' }; }

        // Draws the finished light card (QR + centre photo + name in Colmeak) and resolves with the canvas
        async function buildQRCardCanvas(link, label, photo){
          const t = qrExportTheme();
          try { if (document.fonts && document.fonts.load) await document.fonts.load("700 38px 'Gendy'"); } catch (e) {}
          const qrCanvas = makeStyledQRCanvas(link, label, 1000);
          const size = 640, pad = 60;
          const out = document.createElement('canvas');
          out.width = size; out.height = size + 140;
          const ctx = out.getContext('2d');
          ctx.fillStyle = t.card;
          roundRect(ctx, 0, 0, out.width, out.height, 36);
          ctx.fill();
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(qrCanvas, pad, pad, size - pad * 2, size - pad * 2);
          ctx.fillStyle = t.text;
          ctx.font = "700 38px 'Gendy','Montserrat',sans-serif";
          ctx.textAlign = 'center';
          ctx.fillText(String(label || '').toUpperCase(), out.width / 2, size + 84);
          return out;
        }

        // Build the light picture ahead of time so Share is instant.
        // Browsers only allow sharing right after a tap.
        window.__qrShareBlobs = window.__qrShareBlobs || {};
        function prepareQRShare(codeId, link, label, photo){
          window.__qrShareBlobs[codeId] = buildQRCardCanvas(link, label, photo)
            .then(c => new Promise(r => c.toBlob(r, 'image/png')))
            .catch(() => null);
        }

        // Share the light card as a picture (name on it) with the name, bio and link as the caption
        async function shareQRCard(codeId, text, title){
          try {
            const pending = window.__qrShareBlobs && window.__qrShareBlobs[codeId];
            const blob = pending ? await pending : null;
            if (blob && navigator.share && navigator.canShare) {
              const file = new File([blob], 'stitch-qr.png', { type: 'image/png' });
              if (navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: title || 'Stittch', text: text });
                return true;
              }
            }
          } catch (e) { if (e && e.name === 'AbortError') return true; }
          return false;
        }

        async function downloadQRCard(codeId, filename){
          const pending = window.__qrShareBlobs && window.__qrShareBlobs[codeId];
          const blob = pending ? await pending : null;
          if (!blob) { openAppAlertModal('QR code is still generating, try again in a moment.'); return; }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.download = filename; a.href = url; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          qrFlash('save', 'Saved');
        }

        function profileQRHTML(){
          const photoHTML = profileData.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(profileData.photo))}" class="w-full h-full object-cover">` : Icon('camera','w-5 h-5 text-white');
          return qrScreenHTML('profile-qr-code', photoHTML, '@' + escapeHtml(profileData.username), 'shareProfileQR()', 'copyProfileQRLink()', 'downloadProfileQR()');
        }

        function qrActionButton(icon,label,onclick){
          return `
            <button onclick="${onclick}" class="flex flex-col items-center gap-1 flex-shrink-0" style="color:${qrTheme().text};">
              ${Icon(icon,'w-4 h-4')}
              <span class="text-[10px] font-medium" style="color:${qrTheme().sub};">${label}</span>
            </button>`;
        }

        function initProfileQRCode(){
          const el = document.getElementById('profile-qr-code');
          if (!el) return;
          if (typeof QRCode === 'undefined') { qrFail(el, 'initProfileQRCode'); return; }
          Array.from(el.querySelectorAll('canvas, table, img:not([data-qr-logo])')).forEach(n => n.remove());
          try { renderStyledQRInto(el, profileQRLink(), profileData.username); } catch (e) { qrFail(el, 'initProfileQRCode'); return; }
          prepareQRShare('profile-qr-code', profileQRLink(), profileData.username, profileData.photo);
        }

        function profileQRShareText(){
          const bio = String(profileData.bio || '').trim().slice(0, 200);
          return `${profileData.name || profileData.username} (@${profileData.username}) on Stittch${bio ? '\n' + bio : ''}\n${profileQRLink()}`;
        }

        async function shareProfileQR(){
          const link = profileQRLink();
          if (await shareQRCard('profile-qr-code', profileQRShareText(), profileData.name)) return;
          if (navigator.share) {
            navigator.share({ title: profileData.name, text: `Check out ${escapeHtml(profileData.username)} on Stittch`, url: link }).catch(() => {});
          } else {
            copyProfileQRLink();
          }
        }

        function copyProfileQRLink(){
          const link = profileQRLink();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => qrFlash('copy', 'Link copied')).catch(() => openAppAlertModal(link));
          } else {
            openAppAlertModal(link);
          }
        }

        function downloadProfileQR(){
          downloadQRCard('profile-qr-code', `${profileData.username}-qr.png`);
        }

        function roundRect(ctx, x, y, w, h, r){
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
          ctx.closePath();
        }

        function settingsRowPush(){
          return settingsRow('bell','Push notifications', `<span id="profile-menu-push-sub">${(typeof pushSettingsSub === 'function') ? pushSettingsSub() : ''}</span>`, "pushSettingsTap()");
        }

        // ---- Profile overflow menu ("Settings and activity") ----
        // Grouped white cards, one tinted icon tile per row (see .stg-* in styles.css)
        const STG_TONES = {
          blue:  ['#e0efff', '#1E90FF'],
          amber: ['#fef3c7', '#d97706'],
          green: ['#dcfce7', '#15803d'],
          purple:['#ede9fe', '#7c3aed'],
          red:   ['#fee2e2', '#dc2626']
        };
        // Thin outline icons for the Settings page (grey on rows, blue on the three top tiles)
        const STG_PATHS = {
          moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
          bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
          chat:'<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>',
          mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
          download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
          help:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/>',
          flag:'<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>',
          phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
          shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
          file:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
          bars:'<path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/>',
          ban:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
          card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
          dash:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'
        };
        function stgOutline(name, size){
          size = size || 22;
          return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;">${STG_PATHS[name] || ''}</svg>`;
        }
        function stgRow(icon, label, val, onclick, opts){
          opts = opts || {};
          return `
            <button ${opts.id ? `id="${opts.id}" ` : ''}onclick="${onclick}" class="stg-row w-full flex items-center text-left" style="gap:12px;padding:13px 0;">
              <span class="stg-ico flex items-center justify-center flex-shrink-0" style="width:24px;">${stgOutline(icon)}</span>
              <span class="stg-title flex-1 min-w-0 truncate" style="font-size:15px;font-weight:500;">${label}</span>
              ${val ? `<span class="stg-sub flex-shrink-0" style="font-size:13px;">${val}</span>` : ''}
              ${opts.hideArrow ? '' : `<span class="stg-chev flex-shrink-0">${RowArrow('w-4 h-4')}</span>`}
            </button>`;
        }
        function stgToggleRow(icon, label, val, checked, onclick){
          return `
            <div class="stg-row w-full flex items-center" style="gap:12px;padding:13px 0;">
              <span class="stg-ico flex items-center justify-center flex-shrink-0" style="width:24px;">${stgOutline(icon)}</span>
              <span class="stg-title flex-1 min-w-0 truncate" style="font-size:15px;font-weight:500;">${label}</span>
              ${val ? `<span class="stg-sub flex-shrink-0" style="font-size:13px;">${val}</span>` : ''}
              <button onclick="${onclick}" aria-label="${label}" class="relative flex-shrink-0" style="width:44px;height:26px;border-radius:9999px;border:1px solid ${checked ? 'transparent' : '#d1d5db'};background:${checked ? `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` : '#e5e7eb'};transition:background .15s ease;">
                <span data-sw="${checked ? 1 : 0}" data-swx="18" style="position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.35);transform:translateX(${checked ? '18px' : '0'});transition:transform .5s cubic-bezier(.34,1.56,.64,1);"></span>
              </button>
            </div>`;
        }
        function stgGroup(title, rowsHtml){
          return `
            <div style="margin-top:16px;">
              <div class="stg-k" style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;font-size:13px;color:#6b7280;margin:0 4px 8px;">${title}</div>
              <div class="stg-card stg-plain">${rowsHtml}</div>
            </div>`;
        }
        function stgTile(icon, title, sub, onclick){
          return `
            <button onclick="${onclick}" class="stg-tg text-left" style="min-width:0;width:100%;height:100%;">
              <span class="stg-tg-ico">${stgOutline(icon, 22)}</span>
              <div class="stg-title stg-tg-t">${title}</div>
              <div class="stg-sub stg-tg-s truncate">${sub}</div>
            </button>`;
        }
        function stgProfileCardHTML(){
          const name = escapeHtml(profileShownName() || '');
          const uname = (typeof profileShownUsername === 'function' ? profileShownUsername() : '') || '';
          const photo = profileData && profileData.photo;
          const avatar = photo
            ? `<img alt="Profile photo" src="${photo}" class="w-full h-full object-cover">`
            : (avInitialsHTML(avMe()) || `<span class="stg-avatar-ico">${Icon('user','w-6 h-6')}</span>`);
          return `
            <div class="flex items-center" style="gap:14px;margin:14px 0 16px;">
              <div class="stg-avatar rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style="width:56px;height:56px;">${avatar}</div>
              <div class="flex-1 min-w-0">
                <div class="stg-title font-bold truncate" style="font-size:16px;">${name || 'Your profile'}</div>
                ${uname ? `<div class="stg-sub truncate" style="font-size:13px;">@${escapeHtml(uname)}</div>` : ''}
              </div>
            </div>`;
        }
        function stgProRowHTML(){
          if (!window.PRO_ON) return '';
          const plan = (typeof payTokensLabel === 'function') ? payTokensLabel() : '';
          return stgRow('card', 'Stittch Pro', plan, "openPayments('buy')", { id: 'stg-pro-row' });
        }
        function stgRefreshProRow(){
          const a = document.getElementById('stg-pro-row'), b = document.getElementById('stg-ref-row');
          if (!a) return;
          if (b) b.remove();
          a.outerHTML = stgProRowHTML();
        }
        function profileMenuHTML(){
          const installed = (typeof stitchAppInstalled === 'function' && stitchAppInstalled());
          const nBlocked = blockedAccounts.length;
          return `
            <div class="flex-1 overflow-y-auto">
              ${overlayHeader('Settings', '20px', null, null, { hideOnScroll:true, right:true, titleClass:'stg-head-title', deskCrumb: [['Settings']] })}
              <div class="px-5 stg-main" style="padding-bottom:28px;">
              ${stgGroup('Account', `
                ${stgProRowHTML()}
                ${stgRow('bars', 'Activity', 'Posts, likes', "openOverlayFrom('profileMenu','profileAnalytics')")}
                ${stgRow('ban', 'Blocked', nBlocked ? String(nBlocked) : 'None', "openOverlay('blockedAccounts')")}
                ${(typeof isCurrentUserAdmin === 'function' && isCurrentUserAdmin()) ? stgRow('dash', 'Admin Dashboard', '', "openAdminDashboard()") : stgRow('dash', 'Dashboard', '', "openPosterDashboard()")}
              `)}
              ${(typeof payLoad === 'function' && typeof setTimeout === 'function') ? (setTimeout(function(){ payLoad().then(function(){ if (typeof stgRefreshProRow === 'function') stgRefreshProRow(); }).catch(function(){}); }, 0), '') : ''}
              ${stgGroup('Preferences', `
                ${stgToggleRow('moon','Theme', appPrefs.theme === 'dark' ? 'Dark' : 'Light', appPrefs.theme === 'dark', "toggleTheme()")}
                ${stgToggleRow('bell','Reminders and updates', '', appPrefs.notifReminders, "toggleNotifPref('notifReminders')")}
                ${stgToggleRow('chat','New messages', '', appPrefs.notifMessages, "toggleNotifPref('notifMessages')")}
                ${stgToggleRow('mail','Email notifications', '', appPrefs.notifEmail, "toggleNotifPref('notifEmail')")}
                ${stgRow('download','Download the app', installed ? 'Installed' : '', "installAppFromSettings()")}
              `)}
              ${stgGroup('Support', `
                ${stgRow('help','Help Center', '', "openOverlay('helpCenter')")}
                ${stgRow('flag','Report an issue', '', "openOverlayFrom('profileMenu','reportIssue')")}
                ${stgRow('phone','Contact us', '', "openOverlayFrom('profileMenu','contactUs')")}
              `)}
              ${stgGroup('Legal', `
                ${stgRow('shield','Privacy Policy', '', "openOverlay('privacyPolicy')")}
                ${stgRow('file','Terms of Service', '', "openOverlay('termsOfService')")}
              `)}
              <button onclick="authSignOut()" class="w-full text-center" style="margin-top:22px;padding:10px 0;font-weight:600;font-size:15px;color:#ef4444;">Sign out</button>
              <button onclick="openDeleteAccountSheet()" class="w-full text-center" style="margin-top:4px;padding:10px 0 18px;font-weight:600;font-size:15px;color:#ef4444;">Delete account</button>
              </div>
            </div>`;
        }

        // ---- Delete account: a pull-up sheet. The red button works only after the username and the phrase are typed ----
        function openDeleteAccountSheet(){
          closeDeleteAccountSheet(true);
          if (!document.getElementById('del-acct-css')) {
            const st = document.createElement('style'); st.id = 'del-acct-css';
            st.textContent = '#del-acct-scrim{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9600;opacity:0;transition:opacity .2s;touch-action:none;overscroll-behavior:contain}' +
              '#del-acct-scrim.on{opacity:1}' +
              '#del-acct{position:fixed;left:0;right:0;bottom:0;z-index:9610;background:#fff;border-radius:26px 26px 0 0;padding:10px 20px calc(env(safe-area-inset-bottom,0px) + 20px);transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.8,.2,1);max-width:640px;margin:0 auto;max-height:calc(100dvh - 24px);overflow-y:auto;box-sizing:border-box;overscroll-behavior:contain}' +
              '#del-acct.on{transform:none}' +
              '#del-acct .da-grab{width:40px;height:5px;border-radius:3px;background:#d1d5db;margin:0 auto 14px}' +
              '#del-acct .da-t{font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:21px;color:#111;margin-bottom:8px}' +
              '#del-acct .da-p{font-size:14px;line-height:1.55;color:#4b5563;margin-bottom:10px}' +
              '#del-acct .da-t{display:block;position:static}' +
              '#del-acct .da-top{touch-action:none;user-select:none;-webkit-user-select:none}' +
              '#del-acct label{display:block;font-size:14px;line-height:1.45;color:#374151;margin:16px 0 7px}#del-acct label b{font-weight:700;color:#111;overflow-wrap:anywhere}' +
              '#del-acct input{display:block;width:100%;height:50px;box-sizing:border-box;padding:0 15px;border:1px solid #d9dee7;border-radius:15px;background:#fff;color:#111;font:500 16px/1 Montserrat,sans-serif;outline:0}@supports (corner-shape:squircle){#del-acct input{corner-shape:squircle;border-radius:20px}}' +
              '#del-acct input:focus{border-color:#1e90ff !important}#del-acct input.ok{border-color:#16a34a !important}#del-acct input.bad{border-color:#dc2626 !important}' +
              '#del-acct .da-e{display:none;font-size:13px;line-height:1.4;color:#dc2626;margin:6px 2px 0}#del-acct input.bad+.da-e{display:block}' +
              '#del-acct .da-w{display:flex;align-items:center;gap:9px;margin-top:18px;font-size:14px;font-weight:600;color:#b91c1c}#del-acct .da-w svg{flex:none}' +
              '#del-acct .da-b{display:flex;gap:10px;margin-top:16px}#del-acct .da-b button{flex:1;height:50px;border:0;border-radius:16px;corner-shape:squircle;font:400 15px/1 Gendy,Montserrat,sans-serif;background:#f2f3f5;color:#111}' +
              '#del-acct .da-b .da-go{flex:1.35;background:#dc2626;color:#fff;transition:opacity .15s}#del-acct .da-b .da-go:disabled{opacity:.38}' +
              'body.dark-mode #del-acct label{color:#c3c8d2}body.dark-mode #del-acct label b{color:#f2f2f2}body.dark-mode #del-acct input{background:#262626;border-color:#3f3f44;color:#f2f2f2}body.dark-mode #del-acct .da-w,body.dark-mode #del-acct .da-e{color:#ff8080}' +
              'body.dark-mode #del-acct{background:#1e1e1e}body.dark-mode #del-acct .da-t{color:#f2f2f2}body.dark-mode #del-acct .da-p{color:#9aa3b2}' +
              'body.dark-mode #del-acct .da-grab{background:#5f5f64}body.dark-mode #del-acct .da-b .da-cancel{background:#2f2f32;color:#f2f2f2}' +
              '@media(min-width:1100px){#del-acct{left:50%;right:auto;bottom:auto;top:50%;width:460px;border-radius:26px;transform:translate(-50%,-40%);opacity:0;transition:transform .22s,opacity .22s}#del-acct.on{transform:translate(-50%,-50%);opacity:1}#del-acct .da-grab{display:none}}';
            document.head.appendChild(st);
          }
          const scrim = document.createElement('div'); scrim.id = 'del-acct-scrim';
          const el = document.createElement('div'); el.id = 'del-acct'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Delete account');
          const phrase = 'delete my account', uname = String((typeof profileData !== 'undefined' && profileData && profileData.username) || '').replace(/^@/, '').trim();
          const field = (id, want) => '<label for="' + id + '">To confirm, type <b>' + escapeHtml(want) + '</b></label>' +
            '<input id="' + id + '" data-want="' + escapeHtml(want) + '" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="da-e" role="alert">This does not match ' + escapeHtml(want) + '</div>';
          el.innerHTML = '<div class="da-top"><div class="da-grab"></div><div class="da-t">Delete account</div>' +
            '<div class="da-p">You will lose your profile, posts, messages, collaborations, courses, certificates and saved work.</div></div>' +
            (uname ? field('da-user', uname) : '') + field('da-phrase', phrase) +
            '<div class="da-w"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 7.500v5.500M12 16.500v.1"/></svg><span>This cannot be undone.</span></div>' +
            '<div class="da-b"><button class="da-cancel" type="button" data-close>Cancel</button><button class="da-go" type="button" disabled>Delete account</button></div>';
          document.body.appendChild(scrim); document.body.appendChild(el);
          // Only a tap that starts on the dimmed background closes the sheet (a finger sliding off the sheet onto it does not)
          let scrimDown = false;
          scrim.addEventListener('pointerdown', function(){ scrimDown = true; });
          scrim.onclick = function(){ if (scrimDown) closeDeleteAccountSheet(); scrimDown = false; };
          el.querySelector('.da-cancel').onclick = function(){ closeDeleteAccountSheet(); };
          // Capital letters, extra spaces and a leading @ do not matter. A box turns red only once what is typed can no longer match.
          const go = el.querySelector('.da-go'), ins = Array.from(el.querySelectorAll('input'));
          const clean = function(v){ return String(v || '').replace(/[\s\u00a0\u200b]+/g, ' ').trim().replace(/^@/, '').toLowerCase(); };
          const check = function(){
            let all = true;
            ins.forEach(function(i){
              const v = clean(i.value), w = clean(i.dataset.want), ok = v === w;
              i.classList.toggle('ok', ok);
              i.classList.toggle('bad', !ok && !!v && (document.activeElement !== i || w.indexOf(v) !== 0));
              const line = ok ? '#16a34a' : i.classList.contains('bad') ? '#dc2626' : '';
              if (line) i.style.setProperty('border-color', line, 'important'); else i.style.removeProperty('border-color');
              if (!ok) all = false;
            });
            go.disabled = !all; return all;
          };
          ins.forEach(function(i, n){
            i.addEventListener('input', function(){ check(); place(); }); i.addEventListener('blur', check);
            i.addEventListener('keydown', function(e){ if (e.key !== 'Enter') return; e.preventDefault(); if (ins[n + 1]) ins[n + 1].focus(); else i.blur(); });
          });
          go.onclick = function(){ if (!check()) return; closeDeleteAccountSheet(true); authDeleteAccountNow(); };
          // Phones: while someone types, the sheet opens to the top of the screen, like the Notifications sheet when it is
          // pulled up, so nothing shows above it. When the keyboard goes, it slides back to its own height.
          const EASE = 'height 260ms cubic-bezier(0.22,0.85,0.28,1), max-height 260ms cubic-bezier(0.22,0.85,0.28,1)';
          const setH = function(px){ el.style.setProperty('height', px + 'px', 'important'); el.style.setProperty('max-height', px + 'px', 'important'); };
          const typing = function(){ const f = document.activeElement; return f && f.tagName === 'INPUT' && el.contains(f) ? f : null; };
          let kbSeen = false;
          const keyboard = function(){
            const vv = window.visualViewport, vk = navigator.virtualKeyboard;
            let k = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
            if (vk && vk.boundingRect) k = Math.max(k, Math.round(vk.boundingRect.height || 0));
            return k < 80 ? 0 : k;
          };
          const openFull = function(){
            if (window.innerWidth >= 1100 || !window.matchMedia('(pointer:coarse)').matches) return;
            if (!el.classList.contains('sheet-full')) {
              const h = el.getBoundingClientRect().height;
              el.__defH = h; el.__pullOrig = el.__pullOrig || {};
              el.style.transition = 'none'; setH(h); void el.offsetHeight;
              el.style.transition = EASE; el.classList.add('sheet-full'); 
            }
            setH(window.innerHeight);
          };
          const backDown = function(){
            el.style.paddingBottom = '';
            if (!el.classList.contains('sheet-full') || el.style.willChange === 'height') return;   // a finger is moving it: the shared sheet code finishes that
            el.classList.remove('sheet-full');
            el.style.transition = EASE; setH(el.__defH); el.scrollTop = 0;
            setTimeout(function(){
              if (el.classList.contains('sheet-full')) return;
              el.style.removeProperty('height'); el.style.removeProperty('max-height'); el.style.transition = ''; el.__pullOrig = null; el.__defH = 0;
            }, 290);
          };
          const place = function(){
            if (!el.isConnected || !el.classList.contains('on')) return;
            const k = keyboard(), f = typing();
            if (k) kbSeen = true;
            if (!f || (!k && kbSeen)) { backDown(); return; }
            openFull();
            if (!el.classList.contains('sheet-full')) return;
            // Room under the buttons, so everything can be scrolled clear of the keyboard
            const cover = k || Math.round(window.innerHeight * .48);
            el.style.paddingBottom = (cover + 20) + 'px';
            const box = el.getBoundingClientRect(), low = window.innerHeight - cover - 14, note = f.nextElementSibling;
            const to = Math.max(f.getBoundingClientRect().bottom, note.getBoundingClientRect().bottom) - low, from = f.previousElementSibling.getBoundingClientRect().top - Math.max(box.top, 0) - 14;
            if (to > 0) el.scrollTop += Math.min(to, Math.max(from, 0)); else if (from < 0) el.scrollTop += from;
          };
          el.__place = place;
          if (window.visualViewport) window.visualViewport.addEventListener('resize', place);
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', place);
          el.addEventListener('focusin', function(){
            if (!typing()) return;
            kbSeen = keyboard() > 0; place();
            [300, 600].forEach(function(t){ setTimeout(place, t); });
          });
          el.addEventListener('focusout', function(){ setTimeout(place, 60); });
          // Pulling it up or down is done by the shared sheet code (overlays.js), the same as Notifications
          scrim.addEventListener('touchmove', function(e){ e.preventDefault(); }, { passive: false });
          // The phone's back gesture / back button closes the sheet instead of leaving the page behind it
          try { if (typeof pushModalBackHandler === 'function') { pushModalBackHandler(function(){ closeDeleteAccountSheet(false, true); }); el.__back = true; } } catch (e) {}
          requestAnimationFrame(function(){ scrim.classList.add('on'); el.classList.add('on'); });
        }
        function closeDeleteAccountSheet(now, fromPop){
          const el = document.getElementById('del-acct'), scrim = document.getElementById('del-acct-scrim');
          const legacy = document.getElementById('delete-account-sheet'); if (legacy) legacy.remove();
          if (!el && !scrim) return;
          if (el && el.__place) {
            if (window.visualViewport) window.visualViewport.removeEventListener('resize', el.__place);
            if (navigator.virtualKeyboard) navigator.virtualKeyboard.removeEventListener('geometrychange', el.__place);
            if (el.contains(document.activeElement)) document.activeElement.blur();
          }
          // Give back the history step the sheet took when it opened (unless the back gesture itself is closing it)
          if (el && el.__back) { el.__back = false; if (!fromPop) { try { popModalBackHandler(false); } catch (e) {} } }
          if (now) { if (el) el.remove(); if (scrim) scrim.remove(); return; }
          if (el) { el.style.transform = ''; el.classList.remove('on'); }
          if (scrim) scrim.classList.remove('on');
          setTimeout(function(){ if (el) el.remove(); if (scrim) scrim.remove(); }, 340);
        }

        // ---- Edit Profile: the page is NOT scrollable. It only moves by itself, up above the keyboard
        // while the Bio or "Add link" box is focused, and drops straight back when the keyboard goes ----
        (function setupEditProfileKeyboardAvoidance(){
          const BASE_PAD = 88;
          const LIFT_IDS = ['new-profile-link-input', 'edit-bio'];
          function modalEl(){ return document.getElementById('editProfileModal'); }
          function liftFocused(){
            const m = modalEl();
            const ae = document.activeElement;
            return !!(m && ae && LIFT_IDS.indexOf(ae.id) > -1 && m.contains(ae));
          }
          function lock(m){
            m.style.overflowY = 'hidden';          // no finger-scrolling, ever
            m.style.overscrollBehavior = 'contain';
            m.style.scrollBehavior = 'auto';
          }
          function drop(m){
            lock(m);
            m.style.paddingBottom = BASE_PAD + 'px';
            m.scrollTop = 0;
          }
          function keyboardCovered(){
            const vv = window.visualViewport;
            let h = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
            const vk = navigator.virtualKeyboard;
            if (vk && vk.boundingRect) h = Math.max(h, Math.round(vk.boundingRect.height || 0));
            return h;
          }
          function lift(m){
            const ae = document.activeElement;
            const target = (ae && ae.parentElement) ? ae.parentElement : ae;
            if (!target) return;
            const covered = keyboardCovered();
            const visibleBottom = (window.innerHeight - covered) - 12;
            // room under the content so the page has somewhere to move to
            m.style.paddingBottom = (BASE_PAD + covered + 24) + 'px';
            const over = target.getBoundingClientRect().bottom - visibleBottom;
            if (over > 0) m.scrollTop += over;
          }
          function sync(){
            const m = modalEl();
            if (!m || m.classList.contains('hidden')) return;
            lock(m);
            if (liftFocused() && keyboardCovered() > 80) lift(m);
            else drop(m);
          }
          document.addEventListener('focusin', function(e){
            const m = modalEl();
            if (m && m.contains(e.target)) { sync(); [60, 150, 300, 500].forEach(function(ms){ setTimeout(sync, ms); }); }
          });
          // Keyboard going away: drop the page back down at once
          document.addEventListener('focusout', function(){
            const m = modalEl();
            if (m) drop(m);
            setTimeout(sync, 0);
          });
          if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', sync);
            window.visualViewport.addEventListener('scroll', sync);
          }
          window.addEventListener('resize', sync);
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', sync);
          const mm = modalEl();
          if (mm) {
            lock(mm);
            new MutationObserver(function(){ if (!mm.classList.contains('hidden') && !liftFocused()) lock(mm); })
              .observe(mm, { childList:true, subtree:true });
          }
        })();


        // ---- Full-page screens in #overlay (Match with CV steps, Contact Us, Report an issue):
        // when a text box gets focus, make room above the keyboard and scroll it into view. ----
        (function setupOverlayKeyboardAvoidance(){
          const GAP = 20;
          let state = null; // { sc, pad, top }
          function ovEl(){ return document.getElementById('overlay'); }
          function kbHeight(){
            const vv = window.visualViewport;
            let h = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
            const vk = navigator.virtualKeyboard;
            if (vk && vk.boundingRect) h = Math.max(h, Math.round(vk.boundingRect.height || 0));
            return h;
          }
          function isTextField(el){
            if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return false;
            if (el.tagName === 'INPUT' && /^(checkbox|radio|file|button|submit|range|color)$/i.test(el.type)) return false;
            return true;
          }
          function scrollerOf(el, root){
            for (let n = el.parentElement; n && n !== root.parentElement; n = n.parentElement) {
              const oy = getComputedStyle(n).overflowY;
              if (oy === 'auto' || oy === 'scroll') return n;
              if (n === root) break;
            }
            return null;
          }
          function release(){
            if (!state) return;
            const s = state; state = null;
            s.sc.style.paddingBottom = s.pad;
            s.sc.scrollTop = s.top;
          }
          function lift(){
            const ov = ovEl();
            const ae = document.activeElement;
            if (!ov || ov.classList.contains('hidden') || !ae || !ov.contains(ae) || !isTextField(ae)) { release(); return; }
            const kb = kbHeight();
            if (kb < 80) { release(); return; }
            const sc = scrollerOf(ae, ov);
            if (!sc) return;
            if (!state || state.sc !== sc) { release(); state = { sc: sc, pad: sc.style.paddingBottom, top: sc.scrollTop }; }
            sc.style.paddingBottom = (kb + 28) + 'px';          // room under the content so the page can move up
            const visibleBottom = window.innerHeight - kb - GAP;
            const r = ae.getBoundingClientRect();
            if (r.bottom > visibleBottom) sc.scrollTop += (r.bottom - visibleBottom);
            else if (r.top < 70) sc.scrollTop -= (70 - r.top);
          }
          document.addEventListener('focusin', function(e){
            const ov = ovEl();
            if (ov && ov.contains(e.target) && isTextField(e.target)) {
              lift(); [60, 150, 300, 500].forEach(function(ms){ setTimeout(lift, ms); });
            }
          });
          // Keyboard closing / tapping away: drop immediately (unless focus just moved to another box)
          document.addEventListener('focusout', function(){
            setTimeout(function(){
              const ov = ovEl(); const ae = document.activeElement;
              if (!(ov && ae && ov.contains(ae) && isTextField(ae))) release();
            }, 0);
          });
          if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', lift);
            window.visualViewport.addEventListener('scroll', lift);
          }
          window.addEventListener('resize', lift);
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', lift);
        })();
