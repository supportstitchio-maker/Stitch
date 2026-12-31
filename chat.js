const inboxFilters = [['general','All',0],['collaborations','Collaborations',0],['requests','Requests',3]];
        let selectMode = false;
        let selectedConvos = new Set();
        let inboxMenuOpen = false;
        let inboxFilterMenuOpen = false;
        let inboxViewFilter = 'all'; 
        let inboxSearchActive = false; 
        let inboxSearchQuery = '';

        // ---- Inbox search + filter menu ----
        function activateInboxSearch(){
          if (inboxSearchActive) return;
          inboxSearchActive = true;
          sxNewMode = '';
          renderInboxTab();
          const inp = document.getElementById('inbox-search-input');
          if (inp) inp.focus();
        }
        function deactivateInboxSearch(){
          inboxSearchActive = false;
          inboxSearchQuery = '';
          inboxCollabSearchResults = [];
          sxNewMode = '';
          renderInboxTab();
        }
        function onInboxSearchInput(val){
          inboxSearchActive = true;   // desktop shows the box all the time, so typing itself turns the search on
          inboxSearchQuery = val;
          const list = document.getElementById('inbox-list');
          if (list) list.innerHTML = inboxContent();
          scheduleInboxCollabSearch();
        }

        // The menu button on Messages: a small drop menu right under it (sxMenu lives in tutor-chat.js)
        function toggleInboxFilterMenu(){
          if (sxMenuClose()) return;
          sxMenu(document.getElementById('inbox-filter-btn'), [
            ['pin', 'Pinned', () => toggleInboxViewFilter('pinned'), inboxViewFilter === 'pinned' ? 'on' : ''],
            ['check', 'Select chats', () => { selectMode = true; selectedConvos.clear(); renderInboxTab(); }]
          ]);
        }

        // Phones: the pin beside the title. Tap for your pinned chats, tap again for all of them. (Hold a chat to select it.)
        function inboxPinnedTap(){
          if (inboxViewFilter !== 'pinned') inboxFilter = 'general';
          toggleInboxViewFilter('pinned');
        }

        function closeInboxFilterMenuDom(){ sxMenuClose(); }

        function setInboxViewFilter(val){
          inboxViewFilter = val;
          closeInboxFilterMenuDom();
          if (val === 'pinned' && inboxFilter === 'requests') inboxFilter = 'general';
          renderInboxTab();
        }
        // Tapping the active filter again turns it off (back to all messages).
        function toggleInboxViewFilter(val){
          setInboxViewFilter(inboxViewFilter === val ? 'all' : val);
        }
        // ---- Unread: a pull-up sheet (opened from the Messages menu), same behaviour as Notifications ----
        function unreadSheetOpen(){ return !!document.getElementById('unread-sheet-wrap'); }
        function openUnreadSheet(){
          if (unreadSheetOpen()) return;
          const wrap = document.createElement('div');
          wrap.id = 'unread-sheet-wrap';
          document.body.appendChild(wrap);
          pushModalBackHandler(closeUnreadSheet);
          wrap.setAttribute('data-back', '1');
          renderUnreadSheet();
        }
        function closeUnreadSheet(fromPopState){
          const wrap = document.getElementById('unread-sheet-wrap');
          if (!wrap) return;
          const hadBack = wrap.getAttribute('data-back') === '1';
          wrap.remove();
          if (hadBack) popModalBackHandler(fromPopState === true);
        }
        function openUnreadConvo(id){
          closeUnreadSheet();
          openConversation(id);
        }
        function renderUnreadSheet(){
          const wrap = document.getElementById('unread-sheet-wrap');
          if (!wrap) return;
          const list = [...primaryConvos, ...collabConvos]
            .filter(c => c.unread && !c.read)
            .sort((a, b) => (b._lastMsgAt || b._localAt || 0) - (a._lastMsgAt || a._localAt || 0));
          const total = list.reduce((n, c) => n + (c.unreadCount || 1), 0);
          const rows = list.map(c => `
            <div class="un-row" onclick="openUnreadConvo('${escapeForJsAttr(c.id)}')">
              <div class="un-av mg-av w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-6 h-6')}</div>
              <div class="un-mid">
                <div class="un-name">${escapeHtml(c.name || '')}</div>
                <div class="un-prev">${escapeHtml(convoRowPreviewPrefix(c))}${previewWithIconHTML(c.preview || '')}</div>
              </div>
              <div class="un-side">
                <div class="un-time">${escapeHtml(c.time || '')}</div>
                <div class="flex items-center gap-1.5">${c.mentioned ? mentionAtBadge() : ''}${unreadCountBadge(c.unreadCount, c.mentioned)}</div>
              </div>
            </div>`).join('');
          wrap.innerHTML = `
            <div onclick="closeUnreadSheet()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div class="bg-white nb-sheet un-sheet" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;max-width:640px;margin:0 auto;height:82vh;display:flex;flex-direction:column;animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);">
              <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:10px auto 6px;flex-shrink:0;"></div>
              <div class="flex items-center justify-between px-5 pb-2 pt-1 flex-shrink-0" style="min-height:44px;">
                <h1 class="text-base font-bold font-display grad-text">Unread${total ? ` (${total > 99 ? '99+' : total})` : ''}</h1>
              </div>
              <div class="nb-sheet-scroll overflow-y-auto no-scrollbar flex-1 px-5" style="padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));">
                ${rows || '<div class="un-empty">You\'re all caught up. No unread messages.</div>'}
              </div>
            </div>`;
        }
        window.openUnreadSheet = openUnreadSheet;
        window.closeUnreadSheet = closeUnreadSheet;
        window.openUnreadConvo = openUnreadConvo;

        const primaryConvos = [];
        const requestConvos = [];
        const sentRequestConvos = [];
        const collabConvos = [];

        // ---- XSS hardening helpers ----
        function safeChatUrl(u){
          if (typeof u !== 'string') return '';
          const s = u.trim();
          if (!s || s.length > 8000000) return '';
          if (/^data:(?:image|video|audio)\/[a-z0-9.+-]+;base64,[a-z0-9+\/=]+$/i.test(s)) return s;
          if (/^blob:/i.test(s)) return s;
          try {
            const x = new URL(s, window.location.href);
            return (x.protocol === 'https:' || x.protocol === 'http:') ? s : '';
          } catch (e) { return ''; }
        }
        // encodeURIComponent leaves ' ( ) ! * ~ untouched
        function encUriArg(v){
          return encodeURIComponent(String(v == null ? '' : v)).replace(/['()!*~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
        }
        // Cleans an attachments array received from the network or restored from saved state.
        function sanitizeChatAttachments(list){
          if (!Array.isArray(list)) return undefined;
          const out = [];
          list.forEach(a => {
            if (!a || typeof a !== 'object') return;
            const c = Object.assign({}, a);
            c.name = typeof a.name === 'string' ? a.name.slice(0, 255) : '';
            c.type = typeof a.type === 'string' ? a.type.slice(0, 100) : '';
            if (c.type === 'stitch/post') {
              if (c.thumbnail != null) c.thumbnail = safeChatUrl(c.thumbnail) || undefined;
              if (c.oppId != null) { c.oppId = /^[A-Za-z0-9_-]{1,80}$/.test(String(c.oppId)) ? String(c.oppId) : ''; c.title = String(a.title || '').slice(0, 140); }   // an opportunity
              out.push(c);
              return;
            }
            if (c.type === 'stitch/glimpse') {
              const bg = ['light','dark','brand'].includes(a.bg) ? a.bg : 'brand';
              out.push({ type: 'stitch/glimpse', name: '', authorName: String(a.authorName || '').slice(0, 80), caption: String(a.caption || '').slice(0, 200), thumbnail: safeChatUrl(a.thumbnail) || undefined, mediaUrl: safeChatUrl(a.mediaUrl) || undefined, mediaType: a.mediaType === 'video' ? 'video' : (a.mediaUrl ? 'image' : undefined), bg });
              return;
            }
            if (c.type === 'stitch/tutor') { out.push({ type: 'stitch/tutor', name: '' }); return; }   // an answer from Festus in a collaboration
            if (c.type === 'stitch/livefile') {
              // A live document, spreadsheet or slides shared in the chat (opened by live.js)
              const fid = String(a.fileId || '');
              if (!/^[0-9a-f-]{36}$/i.test(fid)) return;
              out.push({ type: 'stitch/livefile', name: String(a.name || '').slice(0, 120), fileId: fid, kind: ['doc','sheet','slides'].includes(a.kind) ? a.kind : 'doc' });
              return;
            }
            if (c.type === 'stitch/work') {
              // A quiz, assignment, exam or practice set in a collaboration (opened by collab-work.js)
              const wid = String(a.workId || '');
              if (!/^[0-9a-f-]{36}$/i.test(wid)) return;
              out.push({ type: 'stitch/work', name: String(a.name || '').slice(0, 140), workId: wid, kind: ['assignment','quiz','exam','practice'].includes(a.kind) ? a.kind : 'assignment', groups: !!a.groups });
              return;
            }
            if (c.type === 'stitch/challenge') {
              const code = String(a.code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
              if (!code) return;
              out.push({ type: 'stitch/challenge', name: '', code, timePerQ: String(a.timePerQ || '').slice(0, 20), fromName: String(a.fromName || '').slice(0, 80) });
              return;
            }
            if (a.url != null) { c.url = safeChatUrl(a.url); if (!c.url) return; }
            if (a.dataUrl != null) { c.dataUrl = safeChatUrl(a.dataUrl); if (!c.dataUrl) return; }
            if (a.thumbnail != null) c.thumbnail = safeChatUrl(a.thumbnail) || undefined;
            out.push(c);
          });
          return out.length ? out : undefined;
        }
        function sanitizeChatVoice(v){
          if (!v || typeof v !== 'object') return undefined;
          const src = safeChatUrl(v.src);
          if (!src) return undefined;
          return { src, duration: Number(v.duration) > 0 ? Number(v.duration) : 0 };
        }
        // Strips scripts, event handlers and non-web link schemes from converted document HTML.
        function sanitizeDocHtml(html){
          try {
            const t = document.createElement('template');
            t.innerHTML = String(html == null ? '' : html);
            t.content.querySelectorAll('script,style,iframe,object,embed,link,meta,base,form').forEach(n => n.remove());
            t.content.querySelectorAll('*').forEach(n => {
              Array.from(n.attributes).forEach(at => {
                const name = at.name.toLowerCase();
                if (name.startsWith('on')) { n.removeAttribute(at.name); return; }
                if (name === 'href' || name === 'src' || name === 'xlink:href' || name === 'action' || name === 'formaction') {
                  const v = at.value.trim();
                  if (!(/^(https?:|mailto:|#)/i.test(v) || (name === 'src' && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(v)))) n.removeAttribute(at.name);
                }
              });
            });
            return t.innerHTML;
          } catch (e) { return ''; }
        }

        // ---- Contacts list + avatar rendering ----
        // People and collaborations without a photo show their initials on one of 8 fixed colours. The colour comes from the name,
        // so it is the same everywhere. The letters are always 40% of the circle; very small circles show one letter
        const AV_COLORS = ['#1f5fbf', '#0f766e', '#b4430f', '#4d7c0f', '#7c3aed', '#be185d', '#92600a', '#0e7490'];
        function avKey(name){ return String(name || '').replace(/\(you\)\s*$/i, '').replace(/^@/, '').trim(); }
        function avIndex(name){ const s = avKey(name).toLowerCase(); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return ((h ^ (h >>> 9)) >>> 0) % 8; }
        function avColor(name){ return AV_COLORS[avIndex(name)]; }
        function avLetters(name){
          const s = avKey(name).replace(/^(mr|mrs|ms|dr|prof)\.?\s+/i, '');
          if (!s || /^(unknown|someone|member|space member|deleted user|unnamed( user)?|stittch( member)?|you|your profile|moderator|user)$/i.test(s)) return '';
          const w = s.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(x => /\p{L}/u.test(x));
          if (!w.length) return '';
          return (Array.from(w[0])[0] + (w.length > 1 ? Array.from(w[w.length - 1])[0] : '')).toUpperCase();
        }
        function avInitialsHTML(name){
          const l = Array.from(avLetters(name));
          if (!l.length) return '';
          return `<span class="av-ini" aria-hidden="true" style="background:${avColor(name)} !important;"><b style="color:#fff !important;">${escapeHtml(l[0])}${l[1] ? `<i>${escapeHtml(l[1])}</i>` : ''}</b></span>`;
        }
        // Initials when there is a real name, otherwise the plain icon
        function avFace(name, icon, iconSizeClass){
          return ((!icon || /^(user|users|person|people)$/.test(icon)) && avInitialsHTML(name)) || Icon(icon || 'user', iconSizeClass);
        }
        function avMe(){ const p = (typeof profileData !== 'undefined' && profileData) ? profileData : {}; return (p.name || '').trim() || (p.username || '').trim(); }
        // Green dot: a quarter of the circle, bottom right, only for someone who really is online
        function avOnCls(c){ return c && c.icon !== 'users' && c.otherUserId && !c.mine && typeof isUserOnline === 'function' && isUserOnline(c.otherUserId) ? ' on' : ''; }
        // Four faces, then how many more
        function avStackHTML(list){
          if (!list || list.length < 5) return '';
          return `<span class="av-stk" aria-hidden="true">${list.slice(0, 4).map(m => `<span>${avatarMediaHTML(m.photo, 'user', 'w-4 h-4', m.mine ? avMe() : m.name)}</span>`).join('')}<span class="n">+${Math.min(99, list.length - 4)}</span></span>`;
        }
        function avatarMediaHTML(photo, icon, iconSizeClass, name){
          if (!photo) return avFace(name, icon, iconSizeClass);
          return `<img alt="Profile photo" src="${escapeHtml(safeChatUrl(String(photo)))}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
            <div class="w-full h-full items-center justify-center" style="display:none;">${avFace(name, icon, iconSizeClass)}</div>`;
        }

        function avatarInnerHTML(c, iconSizeClass){
          return avatarMediaHTML(c && c.photo, c && c.icon, iconSizeClass, c && (c.mine ? (avMe() || c.name) : (c.name || c.username)));
        }

        async function refreshPhotosFromProfiles(entries){
          const sb = getSupabaseClient();
          if (!sb) return false;
          const ids = [...new Set(entries.filter(e => e.otherUserId).map(e => e.otherUserId))];
          if (!ids.length) return false;
          try {
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,photo').in('user_id', ids);
            if (!data) return false;
            const photoById = {};
            data.forEach(r => { photoById[r.user_id] = isBlockedWith(r.user_id) ? null : (r.photo || null); });
            let changed = false;
            entries.forEach(e => {
              if (!e.otherUserId || !Object.prototype.hasOwnProperty.call(photoById, e.otherUserId)) return;
              const fresh = photoById[e.otherUserId];
              if (fresh !== e.photo) { e.photo = fresh; changed = true; }
            });
            return changed;
          } catch (e) { console.warn('Refreshing contact photos failed:', e); return false; }
        }

        async function refreshAllContactPhotos(){
          const all = convoArrays().flat();
          const changed = await refreshPhotosFromProfiles(all);
          if (!changed) return;
          all.forEach(c => { if (convoMeta[c.id]) convoMeta[c.id].photo = c.photo; });
          queueSaveUserState();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'myContacts') {
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = myContactsHTML();
          }
          if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab();
        }

        // Last-seen times for everyone in the chat list, fetched together so a chat opens with the real date
        // Kept per person, so rebuilding a chat's details can't lose it
        let lastActivesAt = 0; const lastActiveById = {};
        async function loadLastActives(){
          if (Date.now() - lastActivesAt < 60000) return;
          const sb = getSupabaseClient(); if (!sb) return;
          const metas = Object.keys(convoMeta).map(k => convoMeta[k]).concat(convoArrays().flat()).filter(m => m && m.otherUserId);
          const ids = [...new Set(metas.map(m => m.otherUserId))].slice(0, 200);
          if (!ids.length) return;
          lastActivesAt = Date.now();
          try {
            const { data, error } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,last_active').in('user_id', ids);
            if (error || !data) { lastActivesAt = 0; return; }
            data.forEach(x => { if (x.last_active) lastActiveById[x.user_id] = x.last_active; });
            if (activeConvoId) refreshConvoStatusLine(activeConvoId);
          } catch (e) { lastActivesAt = 0; }
        }

        async function refreshConvoAvatarFromProfile(convoId, again){
          const meta = convoMeta[convoId] || (activeConvoId === convoId ? activeConvoMetaSafe(convoId) : null);
          if (!meta || !meta.otherUserId) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data: row, error: rowError } = await sb.from(PUBLIC_PROFILES_TABLE).select('photo,username,name,last_active').eq('user_id', meta.otherUserId).maybeSingle();
            // A dropped connection must not wipe the photo and last seen we already have: keep them and try once more
            if (rowError) { if (!again) setTimeout(() => refreshConvoAvatarFromProfile(convoId, true), 4000); return; }
            // A chat started before the person's details were known only has a placeholder name
            let nameFixed = false;
            const realName = row && (row.name || row.username);
            if (realName && (!meta.name || meta.name === 'Stittch member' || meta.name === 'Stitch member' || meta.name === 'Someone') && convoMeta[convoId]) {
              convoMeta[convoId].name = realName;
              const ph = convoArrays().flat().find(x => x.id === convoId);
              if (ph) ph.name = realName;
              nameFixed = true;
            }
            if (row && row.last_active) lastActiveById[meta.otherUserId] = row.last_active;
            const blockedPair = isBlockedWith(meta.otherUserId);
            const freshPhoto = blockedPair ? null : ((row && row.photo) || null);
            const freshUsername = (row && row.username) || '';
            const freshLastActive = blockedPair ? null : ((row && row.last_active) || null);
            const photoChanged = freshPhoto !== meta.photo;
            const usernameChanged = freshUsername && freshUsername !== meta.username;
            const lastActiveChanged = freshLastActive !== meta.lastActive;
            if (!convoMeta[convoId]) return;
            if (lastActiveChanged) convoMeta[convoId].lastActive = freshLastActive;
            if (activeConvoId === convoId) refreshConvoStatusLine(convoId);
            if (!photoChanged && !usernameChanged && !nameFixed) { if (nameFixed) queueSaveUserState(); return; } 
            convoMeta[convoId].photo = freshPhoto;
            if (usernameChanged) convoMeta[convoId].username = freshUsername;
            const entry = convoArrays().flat().find(c => c.id === convoId);
            if (entry) {
              entry.photo = freshPhoto;
              if (usernameChanged) entry.username = freshUsername;
            }
            queueSaveUserState();
            if (activeConvoId === convoId) {
              const headerAvatar = document.getElementById('chat-header-avatar');
              if (headerAvatar) headerAvatar.innerHTML = avatarInnerHTML(convoMeta[convoId], 'w-5 h-5');
              const headerName = document.getElementById('chat-header-name');
              if (headerName) { headerName.textContent = convoDisplayName(convoMeta[convoId]); headerName.classList.toggle('cv-long-name', headerName.textContent.length > 20); }
            }
            if (callState.convoId === convoId) {
              const stageWrap = document.getElementById('call-stage-wrap');
              if (stageWrap) stageWrap.innerHTML = callStageHTML();
            }
            const inboxList = document.getElementById('inbox-list');
            if (inboxList) inboxList.innerHTML = inboxContent();
          } catch (e) {  }
        }

        // ---- Presence: who's online right now ----
        let onlineUserIds = new Set();
        let presenceChannel = null;
        let presenceSubscribedForUserId = null;

        async function subscribeToPresence(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (presenceChannel && presenceSubscribedForUserId === myId) return;
          if (presenceChannel) { try { sb.removeChannel(presenceChannel); } catch (e) {  } presenceChannel = null; }
          presenceSubscribedForUserId = myId;
          presenceChannel = sb.channel('online-users', { config: { presence: { key: myId } } });
          presenceChannel
            .on('presence', { event: 'sync' }, () => {
              const state = presenceChannel.presenceState();
              onlineUserIds = new Set(Object.keys(state));
              refreshAllVisiblePresenceUI();
            })
            .subscribe(async (status) => {
              if (status === 'SUBSCRIBED') {
                try { await presenceChannel.track({ online_at: new Date().toISOString() }); } catch (e) {  }
              }
            });
          document.addEventListener('visibilitychange', () => {
            if (!presenceChannel) return;
            if (document.visibilityState === 'visible') {
              presenceChannel.track({ online_at: new Date().toISOString() }).catch(() => {});
            } else {
              presenceChannel.untrack().catch(() => {});
            }
          });
          window.addEventListener('beforeunload', () => {
            if (presenceChannel) presenceChannel.untrack().catch(() => {});
          });
        }

        function isUserOnline(userId){
          if (isBlockedWith(userId)) return false;
          return !!userId && onlineUserIds.has(String(userId));
        }

        function refreshAllVisiblePresenceUI(){
          if (activeConvoId) refreshConvoStatusLine(activeConvoId);
          const inboxList = document.getElementById('inbox-list');
          if (currentTab === 3 && inboxList) inboxList.innerHTML = inboxContent();
        }

        // ---- Presence: "last active" heartbeat, so offline users show a real last-seen time ----
        let lastActiveHeartbeatTimer = null;

        async function startLastActiveHeartbeat(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          const beat = async () => {
            if (document.visibilityState !== 'visible') return;
            try { await sb.from(PUBLIC_PROFILES_TABLE).update({ last_active: new Date().toISOString() }).eq('user_id', myId); } catch (e) {  }
          };
          beat();
          if (lastActiveHeartbeatTimer) clearInterval(lastActiveHeartbeatTimer);
          lastActiveHeartbeatTimer = setInterval(beat, 120000);
          document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') beat(); });
        }

        // ---- Typing indicator (per open conversation) ----
        let convoTypingChannel = null;
        let convoTypingChannelId = null;
        let typingByConvo = {}; // convoId -> boolean (the OTHER person is typing)
        let typingClearTimers = {};
        let iAmTypingSendTimer = null;
        let iAmTypingActive = false;
        let recordingByConvo = {}; // convoId -> boolean (the OTHER person is recording a voice note)
        let recordingClearTimers = {};

        function joinConvoTypingChannel(convoId){
          const sb = getSupabaseClient();
          if (!sb || !convoId) return;
          if (convoTypingChannelId === convoId && convoTypingChannel) return;
          leaveConvoTypingChannel();
          convoTypingChannelId = convoId;
          convoTypingChannel = sb.channel('typing:' + convoId, { config: { private: true, broadcast: { self: false } } });
          const typingCh = convoTypingChannel;
          convoTypingChannel
            .on('broadcast', { event: 'typing' }, (msg) => {
              const payload = msg && msg.payload;
              if (!payload) return;
              typingByConvo[convoId] = !!payload.typing;
              if (typingClearTimers[convoId]) clearTimeout(typingClearTimers[convoId]);
              if (payload.typing) {
                // Safety net in case a "stopped typing" broadcast is lost (tab closed, etc.)
                typingClearTimers[convoId] = setTimeout(() => {
                  typingByConvo[convoId] = false;
                  if (activeConvoId === convoId) refreshConvoStatusLine(convoId);
                }, 6000);
              }
              if (activeConvoId === convoId) refreshConvoStatusLine(convoId);
            })
            .on('broadcast', { event: 'recording' }, (msg) => {
              const payload = msg && msg.payload;
              if (!payload) return;
              recordingByConvo[convoId] = !!payload.recording;
              if (recordingClearTimers[convoId]) clearTimeout(recordingClearTimers[convoId]);
              if (payload.recording) {
                // Safety net in case a "stopped recording" broadcast is lost.
                recordingClearTimers[convoId] = setTimeout(() => {
                  recordingByConvo[convoId] = false;
                  if (activeConvoId === convoId) refreshConvoStatusLine(convoId);
                }, 15000);
              }
              if (activeConvoId === convoId) refreshConvoStatusLine(convoId);
            })
            .subscribe((status) => {
              // A chat that has not started yet has no typing line: do not keep asking
              if (status === 'CHANNEL_ERROR' && convoTypingChannel === typingCh) { convoTypingChannel = null; convoTypingChannelId = null; setTimeout(() => { try { sb.removeChannel(typingCh); } catch (e) {} }, 0); }
            });
        }

        function leaveConvoTypingChannel(){
          if (iAmTypingSendTimer) { clearTimeout(iAmTypingSendTimer); iAmTypingSendTimer = null; }
          if (iAmTypingActive && convoTypingChannel) sendTypingBroadcast(false);
          iAmTypingActive = false;
          if (convoRecording && convoTypingChannel) sendRecordingBroadcast(false);
          if (convoTypingChannel) {
            const sb = getSupabaseClient();
            if (sb) { try { sb.removeChannel(convoTypingChannel); } catch (e) {  } }
            convoTypingChannel = null;
          }
          convoTypingChannelId = null;
        }

        function sendTypingBroadcast(typing){
          if (!convoTypingChannel) return;
          convoTypingChannel.send({ type: 'broadcast', event: 'typing', payload: { typing } });
        }

        function sendRecordingBroadcast(recording){
          if (!convoTypingChannel) return;
          convoTypingChannel.send({ type: 'broadcast', event: 'recording', payload: { recording } });
        }

        function notifyConvoTyping(){
          if (!activeConvoId || !convoTypingChannel) return;
          if (!iAmTypingActive) {
            iAmTypingActive = true;
            sendTypingBroadcast(true);
          }
          if (iAmTypingSendTimer) clearTimeout(iAmTypingSendTimer);
          iAmTypingSendTimer = setTimeout(() => {
            iAmTypingActive = false;
            sendTypingBroadcast(false);
          }, 2500);
        }

        function convoStoppedTypingNow(){
          if (iAmTypingSendTimer) { clearTimeout(iAmTypingSendTimer); iAmTypingSendTimer = null; }
          if (iAmTypingActive) { iAmTypingActive = false; sendTypingBroadcast(false); }
        }

        function refreshConvoStatusLine(convoId){
          if (activeConvoId !== convoId) return;
          const meta = convoMeta[convoId];
          if (!meta) return;
          const el = document.getElementById('chat-header-status');
          if (el) el.textContent = convoLastSeenText(meta);
          const avw = document.getElementById('chat-header-avw');
          if (avw) avw.classList.toggle('on', !!avOnCls(meta));
          const profileEl = document.getElementById('convo-profile-status');
          if (profileEl) profileEl.textContent = convoLastSeenText(meta);
          syncConvoTypingBubble(convoId);
        }

        function newMessageContactRow(icon, iconBg, label, onclick, sub, extraIconRight){
          return `
            <button onclick="${onclick}" class="w-full flex items-center gap-3 py-3 text-left">
              <div class="w-11 h-11 rounded-full flex items-center justify-center text-white flex-shrink-0" style="${iconBg}">${Icon(icon,'w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] font-semibold text-gray-900">${label}</div>
                ${sub ? `<div class="text-xs text-gray-400 mt-0.5">${sub}</div>` : ''}
              </div>
              ${extraIconRight ? `<div class="flex-shrink-0 text-gray-400">${Icon(extraIconRight,'w-5 h-5')}</div>` : ''}
            </button>`;
        }

        function contactListRow(c){
          return `
            <button onclick="closeOverlay(); startNewMessageWith('${c.id}')" class="w-full flex items-center gap-3 py-3 text-left">
              <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden cursor-pointer" onclick="event.stopPropagation(); openPersonProfileForConvo('${c.id}')">${avatarInnerHTML(c,'w-5 h-5')}</div>
              <div class="flex-1 min-w-0 cursor-pointer" onclick="event.stopPropagation(); openPersonProfileForConvo('${c.id}')">
                <div class="text-[15px] text-gray-900 truncate">${escapeHtml(c.username || convoDisplayName(c))}</div>
                ${c.name ? `<div class="text-xs text-gray-400 mt-0.5 truncate">${escapeHtml(c.name)}</div>` : ''}
              </div>
            </button>`;
        }

        function myContactsHTML(){
          const all = convoArrays().flat();
          const raw = all.filter(c => c.network && c.icon !== 'users');
          // De-dupe by the actual person (otherUserId), not by conversation id: if the same person
          // ends up with two separate conversation rows both flagged network:true (e.g. a leftover
          const seen = new Set();
          const networkContacts = raw.filter(c => {
            const key = (convoMeta[c.id] && convoMeta[c.id].otherUserId) || c.otherUserId || c.id;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          return `
            ${overlayHeader('My Network', '20px', null, null, { hideOnScroll:true })}
            <div class="flex-1 overflow-y-auto px-5 pb-6">
              <div class="divide-y divide-gray-100">
                ${networkContacts.length ? networkContacts.map(contactListRow).join('') : `<div class="py-6 text-center text-gray-400 text-sm">No network connections yet.</div>`}
              </div>
            </div>`;
        }

        function newMessageContactList(){
          const q = newMessageSearchQuery.trim().toLowerCase();
          const contacts = convoArrays().flat().filter(c => c.icon !== 'users');
          const filtered = q ? contacts.filter(c => c.name.toLowerCase().includes(q)) : contacts;
          if (!filtered.length) return `<div class="py-8 text-center text-gray-400 text-sm">No contacts found${q ? ` for "${escapeHtml(newMessageSearchQuery)}"` : ''}.</div>`;
          return filtered.map(c => `
              <button onclick="startNewMessageWith('${escapeForJsAttr(c.id)}')" class="w-full flex items-center gap-3 py-3 text-left">
                <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden" onclick="event.stopPropagation(); openPersonProfileForConvo('${escapeForJsAttr(c.id)}')">${avatarInnerHTML(c,'w-5 h-5')}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-[15px] text-gray-900 truncate">${escapeHtml(c.name)}</div>
                  ${c.preview ? `<div class="text-xs text-gray-400 mt-0.5 truncate">${previewWithIconHTML(c.preview)}</div>` : ''}
                </div>
              </button>`).join('');
        }

        let newMessageSearchActive = false;
        let newMessageSearchQuery = '';

        function activateNewMessageSearch(){
          newMessageSearchActive = true;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = newMessageHTML();
          const inp = document.getElementById('new-message-search-input');
          if (inp) inp.focus();
        }
        function deactivateNewMessageSearch(){
          newMessageSearchActive = false;
          newMessageSearchQuery = '';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = newMessageHTML();
        }
        function onNewMessageSearchInput(val){
          newMessageSearchQuery = val;
          const list = document.getElementById('new-message-contacts-list');
          if (list) list.innerHTML = newMessageContactList();
        }

        function startNewMessageWith(id){
          openConversation(id);
        }

        let newCollabStep = 'select';
        let newCollabVisibility = 'private'; 
        let newCollabSelected = new Set();
        let newCollabName = '';
        let newCollabDescription = '';
        let newCollabPhoto = null;

        // ---- New message / new collaboration (group chat) setup ----
        function openNewCollaboration(){
          newCollabStep = 'select';
          newCollabVisibility = 'private';
          newCollabSelected = new Set();
          newCollabName = '';
          newCollabDescription = '';
          newCollabPhoto = null;
          // The phone started the app again while this form was open (it does that when the photo page needs memory): carry on from there
          try {
            const d = JSON.parse(sessionStorage.getItem('stitchCollabDraft') || 'null');
            if (d && d.boot !== window.__stitchBootAt && Date.now() - d.at < 30 * 60 * 1000 && (!_cachedAuthUser || d.uid === _cachedAuthUser.id)) {
              newCollabStep = 'name'; newCollabVisibility = d.visibility || 'private'; newCollabSelected = new Set(d.people || []);
              newCollabName = d.name || ''; newCollabDescription = d.description || ''; newCollabPhoto = d.photo || null;
            }
          } catch (e) {}
          newCollabForget();
          openOverlay('newCollaboration');
        }

        // Every letter is kept as it is typed, so drawing the page again (a photo chosen, a person removed) never empties the boxes
        function newCollabTyped(){
          const n = document.getElementById('new-collab-name-input'), d = document.getElementById('new-collab-description-input');
          if (n) newCollabName = n.value;
          if (d) newCollabDescription = d.value;
          try { sessionStorage.setItem('stitchCollabDraft', JSON.stringify({ at: Date.now(), boot: window.__stitchBootAt, uid: (_cachedAuthUser && _cachedAuthUser.id) || null, name: newCollabName, description: newCollabDescription, photo: newCollabPhoto, people: [...newCollabSelected], visibility: newCollabVisibility })); } catch (e) {}
        }
        function newCollabForget(){ try { sessionStorage.removeItem('stitchCollabDraft'); } catch (e) {} }

        function triggerNewCollabPhotoUpload(){
          newCollabTyped();
          let input = document.getElementById('new-collab-photo-input');
          if (!input) {
            input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.id = 'new-collab-photo-input';
            input.className = 'hidden';
            input.onchange = handleNewCollabPhotoSelected;
            document.body.appendChild(input);
          }
          input.click();
        }

        function handleNewCollabPhotoSelected(e){
          const file = e.target.files && e.target.files[0];
          e.target.value = '';
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(ev){
            const img = new Image();
            img.onload = function(){
              const size = 320;
              const canvas = document.createElement('canvas');
              canvas.width = size; canvas.height = size;
              const ctx = canvas.getContext('2d');
              const side = Math.min(img.width, img.height);
              ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
              newCollabPhoto = canvas.toDataURL('image/jpeg', 0.9);
              newCollabTyped();
              if (newCollabStep === 'name') openOverlay('newCollaboration');
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(file);
        }

        function newCollaborationHTML(){
          return newCollabStep === 'name' ? newCollabNameHTML() : newCollabSelectHTML();
        }

        // New collaborations are private: people join when added or through the invite link
        const PRIVATE_COLLAB_MAX_MEMBERS = 500;
        function newCollabContactSource(){
          return convoArrays().flat().filter(c => c.icon !== 'users').map(c => ({ ...c, otherUserId: (convoMeta[c.id] && convoMeta[c.id].otherUserId) || null }));
        }

        function toggleNewCollabContact(id){
          if (newCollabSelected.has(id)) newCollabSelected.delete(id); else newCollabSelected.add(id);
          openOverlay('newCollaboration');
        }

        function filterNewCollabContacts(q){
          q = String(q || '').trim().toLowerCase();
          document.querySelectorAll('#overlay .nc-row').forEach(el => {
            el.style.display = (!q || (el.getAttribute('data-name') || '').indexOf(q) !== -1) ? '' : 'none';
          });
        }
        function newCollabSelectHTML(){
          const contacts = newCollabContactSource();
          const count = newCollabSelected.size;
          const picked = contacts.filter(c => newCollabSelected.has(c.id));
          return `
            <div class="nc-head flex-shrink-0" style="padding-top:calc(var(--top-safe-pad) + 6px);">
              <button onclick="closeOverlay()" class="nc-back" aria-label="Back">${IconBold('back','w-5 h-5')}</button>
              <div class="nc-title">New collaboration</div>
            </div>
            <div class="px-4 pb-1 flex-shrink-0">
              <div class="mg-search nc-search2">
                ${Icon('search','w-4 h-4')}
                <input type="text" class="bg-transparent" oninput="filterNewCollabContacts(this.value)" placeholder="Search people" autocomplete="off">
              </div>
              ${count ? '' : `<div class="nc-hint">${contacts.length ? 'Add people now, or skip this and share a link' : 'Skip this and share a link, so people can join by themselves'}</div>`}
            </div>
            ${picked.length ? `
              <div class="nc-strip flex flex-nowrap gap-4 overflow-x-auto no-scrollbar flex-shrink-0 px-5">
                ${picked.map(c => `
                  <div class="relative flex flex-col items-center gap-1 w-14 flex-shrink-0">
                    <div class="relative">
                      <div class="w-12 h-12 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                      <button onclick="toggleNewCollabContact('${c.id}')" class="nc-strip-x" title="Remove">${Icon('close','w-2.5 h-2.5')}</button>
                    </div>
                    <div class="text-[11px] text-gray-600 text-center truncate w-full">${escapeHtml((c.name || '').split(' ')[0])}</div>
                  </div>`).join('')}
              </div>` : ''}
            <div class="flex-1 overflow-y-auto px-5" style="position:relative;">
              ${contacts.length ? '<div class="nc-label">Contacts</div>' : ''}
              <div class="divide-y divide-gray-100">
                ${contacts.map(c => `
                  <button onclick="toggleNewCollabContact('${c.id}')" data-name="${escapeHtml(String(c.name || '').toLowerCase())}" class="nc-row w-full flex items-center gap-3 py-3 text-left">
                    <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[15px] text-gray-900 truncate">${escapeHtml(c.name)}</div>
                    </div>
                    <div class="nc-ck w-5 h-5 rounded-full ${newCollabSelected.has(c.id) ? `nc-ck-on border-2 bg-[${ROYAL}] border-[${ROYAL}]` : 'border-[3px] border-gray-300'} flex items-center justify-center flex-shrink-0">${newCollabSelected.has(c.id) ? IconBold('check','w-3.5 h-3.5 text-white') : ''}</div>
                  </button>`).join('')}
              </div>
            </div>
            <div class="flex-shrink-0 nc-foot">
              <button onclick="proceedToNewCollabName()" class="nc-pb">${count ? 'Next (' + count + ')' : 'Skip for now'}</button>
            </div>`;
        }

        function proceedToNewCollabName(){
          newCollabVisibility = 'private';
          if (newCollabVisibility === 'private' && newCollabSelected.size + 1 > PRIVATE_COLLAB_MAX_MEMBERS) {
            openAppAlertModal(`Private collaborations can have up to ${PRIVATE_COLLAB_MAX_MEMBERS} members.`);
            return;
          }
          newCollabStep = 'name';
          openOverlay('newCollaboration');
        }

        function backToNewCollabSelect(){
          const input = document.getElementById('new-collab-name-input');
          if (input) newCollabName = input.value;
          const descInput = document.getElementById('new-collab-description-input');
          if (descInput) newCollabDescription = descInput.value;
          newCollabStep = 'select';
          openOverlay('newCollaboration');
        }

        function newCollabNameHTML(){
          const contacts = newCollabContactSource().filter(c => newCollabSelected.has(c.id));
          return `
            <div class="nc-head flex-shrink-0" style="padding-top:calc(var(--top-safe-pad) + 6px);">
              <button onclick="backToNewCollabSelect()" class="nc-back" aria-label="Back">${IconBold('back','w-5 h-5')}</button>
              <div class="nc-title">New collaboration</div>
            </div>
            <div class="flex-1 overflow-y-auto px-5 py-5">
              <div style="height:20px;"></div>
              <input id="new-collab-name-input" oninput="newCollabTyped()" type="text" placeholder="Collaboration name" value="${newCollabName.replace(/"/g,'&quot;')}" class="collab-field w-full bg-gray-100 rounded-2xl px-4 py-3 text-[15px] mb-4" style="outline:none;">
              <textarea id="new-collab-description-input" oninput="newCollabTyped()" placeholder="Description (optional)" rows="2" class="collab-field w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-6" style="outline:none;resize:none;">${newCollabDescription.replace(/</g,'&lt;')}</textarea>
              <div class="flex items-center gap-4 mb-6">
                <div class="relative flex-shrink-0" onclick="triggerNewCollabPhotoUpload()">
                  <div class="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 overflow-hidden">${newCollabPhoto ? `<img alt="Profile photo" src="${escapeHtml(safeChatUrl(String(newCollabPhoto)))}" class="w-full h-full object-cover">` : Icon('users','w-6 h-6')}</div>
                  <div class="absolute nc-cam" style="bottom:-2px;right:-2px;width:22px;height:22px;border-radius:9999px;border:2px solid #fff;display:flex;align-items:center;justify-content:center;background:${ROYAL};color:#fff;">${Icon('camera','w-3 h-3')}</div>
                </div>
                <div class="flex-1 min-w-0">
                  <button onclick="triggerNewCollabPhotoUpload()" class="nc-photo-link text-sm font-semibold" style="color:${ROYAL};">${newCollabPhoto ? 'Change photo' : 'Add a profile picture'}</button>
                  <div class="text-xs text-gray-400 mt-0.5">Optional, you can add one later</div>
                </div>
              </div>
              <div class="text-xs font-semibold text-gray-400 pb-3">${contacts.length ? `Members: ${contacts.length + 1} (with you)` : 'Only you for now. After this you get a link to share.'}</div>
              <div class="flex flex-nowrap gap-4 overflow-x-auto no-scrollbar" style="-webkit-overflow-scrolling:touch;touch-action:pan-x;padding-top:10px;">
                ${contacts.map(c => `
                  <div class="relative flex flex-col items-center gap-1 w-16 flex-shrink-0">
                    <div class="relative">
                      <div class="w-12 h-12 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                      <button onclick="toggleNewCollabContact('${c.id}')" class="absolute flex items-center justify-center" style="top:-4px;right:-4px;width:18px;height:18px;border-radius:9999px;background:#374151;border:2px solid #fff;" title="Remove">${Icon('close','w-2.5 h-2.5 text-white')}</button>
                    </div>
                    <div class="text-[11px] text-gray-600 text-center truncate w-full">${escapeHtml(c.name)}</div>
                  </div>`).join('')}
              </div>
            </div>
            <div class="flex-shrink-0 nc-foot">
              <button onclick="createNewCollaboration()" class="nc-pb">Create</button>
            </div>`;
        }

        async function createNewCollaboration(){
          const input = document.getElementById('new-collab-name-input');
          const typedName = input ? input.value.trim() : '';
          if (!typedName) {
            openAppAlertModal('Please give your collaboration a name.');
            if (input) input.focus();
            return;
          }
          const descInput = document.getElementById('new-collab-description-input');
          const typedDescription = descInput ? descInput.value.trim() : '';
          // Photo is optional and can be skipped
          const contacts = newCollabContactSource().filter(c => newCollabSelected.has(c.id));
          const finalName = typedName;
          const finalDescription = typedDescription;
          const finalPhoto = newCollabPhoto;
          const finalVisibility = newCollabVisibility === 'general' ? 'general' : 'private';
          if (finalVisibility === 'private' && contacts.length + 1 > PRIVATE_COLLAB_MAX_MEMBERS) {
            openAppAlertModal(`Private collaborations can have up to ${PRIVATE_COLLAB_MAX_MEMBERS} members.`);
            return;
          }
          // Random, unguessable id: the invite link is the only key to join, so it must not be
          // derivable from the creation time
          const id = 'c' + Date.now() + '-' + (function(){
            try { return Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, '0')).join(''); }
            catch (e) { return Math.random().toString(16).slice(2, 14) + Math.random().toString(16).slice(2, 14); }
          })();
          const myMember = {
            otherUserId: null, name: (typeof profileData !== 'undefined' && profileData.name) || 'You',
            avatarBg: 'bg-blue-100', icon: 'user', photo: (typeof profileData !== 'undefined' && profileData.photo) || null, mine: true,
          };
          const members = [myMember, ...contacts.map(c => ({ otherUserId: c.otherUserId || null, name: c.name, avatarBg: c.avatarBg, icon: c.icon, photo: c.photo || null, mine: false }))];
          const newConvo = { id, icon:'users', avatarBg:'bg-emerald-100', name: finalName, photo: finalPhoto, preview:'You created this collaboration', time: formatRequestTime(Date.now()), unread:false };
          collabConvos.unshift(newConvo);
          convoMeta[id] = { icon:'users', avatarBg:'bg-emerald-100', name: finalName, description: finalDescription, photo: finalPhoto, preview:'You created this collaboration', members, createdBy: 'me', membersCanAdd: false, visibility: finalVisibility };
          newCollabForget();
          keepGroupPhoto(id, finalPhoto);
          conversationMessages[id] = [{ from:'them', text: contacts.length ? `You created "${finalName}" with ${contacts.map(c => c.name).join(', ')}.` : `You created "${finalName}". Share the link and people can join by themselves.`, time: Date.now() }];
          queueSaveUserState();
          inboxFilter = 'collaborations';
          inboxViewFilter = 'all';
          closeOverlay();
          renderInboxTab();
          openConversation(id);
          const createdRemotely = await collabCreateRemote(id, finalName, finalPhoto, contacts, finalDescription, finalVisibility);
          if (createdRemotely && convoMeta[id]) {
            const myRealId = _cachedAuthUser && _cachedAuthUser.id;
            convoMeta[id].createdBy = myRealId;
            // The creator's own member row was seeded with otherUserId:null at creation time (see
            // myMember above)
            const mineEntry = (convoMeta[id].members || []).find(m => m.mine);
            if (mineEntry && myRealId) mineEntry.otherUserId = myRealId;
            queueSaveUserState();
            // Push each invited person so they're notified even if their app is closed
            const myName = myMember.name;
            contacts.forEach(c => {
              if (!c.otherUserId) return;
              sendPushTo(c.otherUserId, {
                title: 'Added to a group',
                body: `${myName} added you to "${finalName}"`,
                tag: 'collab-add-' + id,
                data: { kind: 'collab_add', convoId: id },
              });
            });
            // Nobody was added: go straight to the group's link, so it can be sent on WhatsApp or anywhere
            if (!contacts.length && activeConvoId === id && window.CW && CW.openInvite) {
              if (!convoMeta[id].inviteKey) await collabFetchInviteKey(id);
              if (activeConvoId === id && convoMeta[id] && convoMeta[id].inviteKey) CW.openInvite(id);
            }
          } else if (!createdRemotely && !contacts.length) {
            openAppAlertModal('The group was made on this device only, so its link will not work yet. Check your connection and create it again.', 'Not saved online');
          } else if (!createdRemotely && contacts.length) {
            pushInAppNotification('Collaboration not synced', `"${finalName}" was created on this device only -- the others won't see it until this syncs. Check your connection or Supabase setup.`);
          }
        }

        // ---- Collaboration (group) membership management ----
        function isMe(userId){
          return !!userId && typeof _cachedAuthUser !== 'undefined' && !!_cachedAuthUser && _cachedAuthUser.id === userId;
        }

        let collabMembersOverlayOpen = false;
        let collabProfileOverlayOpen = false;
        function openCollabMembers(){
          collabMembersOverlayOpen = true;
          collabProfileOverlayOpen = false;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = collabMembersHTML();
        }

        function collabMembersHTML(){
          const id = activeConvoId;
          const meta = convoMeta[id] || {};
          const members = meta.members || [];
          const iAmCreator = isMe(meta.createdBy) || meta.createdBy === 'me' || (window.CW && CW.isAdmin(id));
          const canAddMembers = iAmCreator || (window.CW ? CW.allows(id, 'add') : !!meta.membersCanAdd);
          return `
            <div class="flex-shrink-0 w-full" style="padding-top:var(--top-safe-pad);">
              <div class="px-5 pb-3 flex items-center gap-4">
                <button onclick="closeConvoProfile()">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="font-semibold text-lg font-display grad-text">Members (${members.length})</div>
              </div>
            </div>
            <div class="flex-1 overflow-y-auto p-5">
              ${canAddMembers ? `
              <button onclick="openAddCollabMembers()" class="w-full flex items-center gap-3 py-3 text-left mb-2">
                <div class="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,0.12);color:${ROYAL};">${Icon('plus','w-5 h-5')}</div>
                <div class="text-[15px] font-semibold" style="color:${ROYAL};">Add members</div>
              </button>` : ''}
              ${iAmCreator ? `
              <div class="flat-list rounded-2xl border border-gray-100 bg-white shadow-sm px-4 mb-4">
                ${notificationSettingsRow('users','bg-emerald-50','text-emerald-600','Let members add people', meta.membersCanAdd ? 'Any member can add new people' : 'Only you can add new people', !!meta.membersCanAdd, 'toggleCollabMembersCanAdd()')}
              </div>` : ''}
              <div class="flat-list rounded-2xl border border-gray-100 divide-y bg-white shadow-sm px-4">
                ${orderedCollabMembers(members).map(m => `
                  <div class="flex items-center gap-3 py-3">
                    <div class="flex items-center gap-3 flex-1 min-w-0"${memberTapAttr(m)}>
                    <div class="w-11 h-11 rounded-full ${m.avatarBg || 'bg-gray-100'} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(m,'w-5 h-5')}</div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[15px] text-gray-900 truncate">${escapeHtml(m.name)}${m.mine ? ' (You)' : ''}</div>
                      ${(m.role === 'admin' || (meta.createdBy && m.otherUserId === meta.createdBy)) ? `<div class="text-xs text-gray-400 mt-0.5">Admin</div>` : ''}
                    </div>
                    </div>
                    ${(!m.mine && window.CW && CW.isAdmin(id) && m.otherUserId !== meta.createdBy) ? `
                      <button onclick="CW.memberMenu(event,'${m.otherUserId || ''}','${escapeHtml(m.name).replace(/'/g,"\\'")}')" class="p-2 text-gray-500 flex-shrink-0" title="Member options" aria-label="Member options">${typeof cpDotsIcon === 'function' ? cpDotsIcon() : '...'}</button>
                    ` : (!m.mine && (iAmCreator || meta.createdBy === undefined)) ? `
                      <button onclick="removeCollabMemberTap('${m.otherUserId || ''}','${escapeHtml(m.name).replace(/'/g,"\\'")}')" class="p-2 text-red-500 flex-shrink-0" title="Remove">${Icon('close','w-4 h-4')}</button>
                    ` : ''}
                  </div>`).join('')}
              </div>
            </div>`;
        }

        // Tapping a member of a collaboration opens that person's page; Back returns to the same place in the members list
        let memberPageFrom = null;
        function memberTapAttr(m){ return (m && !m.mine && m.otherUserId) ? ` role="button" tabindex="0" onclick="openCollabMemberPage('${escapeForJsAttr(m.otherUserId)}')" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();this.click();}" style="cursor:pointer"` : ''; }
        function openCollabMemberPage(uid){
          const id = activeConvoId, meta = convoMeta[id]; if (!meta || !uid) return;
          const m = (meta.members || []).find(x => x.otherUserId === uid) || {};
          const panel = typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact' && !collabMembersOverlayOpen && !collabProfileOverlayOpen;
          const sc = document.querySelector(panel ? '#desktop-right-panel-body' : '#overlay .overflow-y-auto');
          memberPageFrom = { id, view: collabMembersOverlayOpen ? 'members' : panel ? 'panel' : 'info', top: sc ? sc.scrollTop : 0 };
          if (!overlayBackAction.personProfile) overlayBackAction.personProfile = (fromPopState) => {
            if (memberPageFrom && overlayReturnTo) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; }
            closeOverlay(fromPopState);
          };
          collabProfileOverlayOpen = false;
          overlayReturnTo = 'conversation';
          openPersonProfile(uid, { name: m.name || 'Stittch member', username: m.username || '', photo: m.photo || null, icon: m.icon || 'user', avatarBg: m.avatarBg || 'bg-blue-50' });
        }
        // Called when Back has just re-opened the chat (overlayGoBack)
        function memberPageBack(){
          const f = memberPageFrom; memberPageFrom = null;
          if (!f || f.id !== activeConvoId || currentOverlayKind !== 'conversation') return;
          if (f.view === 'panel') { const sh = document.getElementById('app-shell'); if (sh) sh.classList.remove('rp-collapsed'); window.__cpOpenedByTap = true; openContactPanel(); const pb = document.getElementById('desktop-right-panel-body'); if (pb) pb.scrollTop = f.top; return; }
          window.__cpNoRise = true;
          if (f.view === 'members') openCollabMembers(); else renderConvoProfile();
          const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = f.top;
        }

        let addCollabSelected = new Set();

        function openAddCollabMembers(){
          collabMembersOverlayOpen = false;
          collabProfileOverlayOpen = false;
          addCollabSelected = new Set();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = addCollabMembersHTML();
        }

        function toggleAddCollabContact(cid){
          if (addCollabSelected.has(cid)) addCollabSelected.delete(cid); else addCollabSelected.add(cid);
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = addCollabMembersHTML();
        }

        function addCollabMembersHTML(){
          const meta = convoMeta[activeConvoId] || {};
          const existingIds = new Set((meta.members || []).map(m => m.otherUserId).filter(Boolean));
          const contacts = newCollabContactSource().filter(c => !existingIds.has(c.otherUserId));
          const count = addCollabSelected.size;
          return `
            <div class="px-5 pb-3 flex-shrink-0 border-b border-gray-100" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center gap-4">
                <button onclick="openCollabMembers()" class="flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-lg font-display truncate grad-text">Add members</div>
                  <div class="text-xs text-gray-400">${count ? count + ' selected' : 'Select contacts to add'}</div>
                </div>
              </div>
            </div>
            <div class="flex-1 overflow-y-auto px-5" style="position:relative;">
              <div class="divide-y divide-gray-100">
                ${contacts.length ? contacts.map(c => `
                  <button onclick="toggleAddCollabContact('${c.id}')" class="w-full flex items-center gap-3 py-3 text-left">
                    <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[15px] text-gray-900 truncate">${escapeHtml(c.name)}</div>
                    </div>
                    <div class="w-5 h-5 rounded-full border-2 ${addCollabSelected.has(c.id) ? `nc-ck-on bg-[${ROYAL}] border-[${ROYAL}]` : 'border-gray-300'} flex items-center justify-center flex-shrink-0">${addCollabSelected.has(c.id) ? IconBold('check','w-3.5 h-3.5 text-white') : ''}</div>
                  </button>`).join('') : `<div class="text-center text-gray-400 text-sm py-8">Everyone in your contacts is already a member.</div>`}
              </div>
            </div>
            ${count ? `
              <div class="flex-shrink-0 flex justify-end" style="padding:0 1.25rem calc(env(safe-area-inset-bottom, 0px) + 16px);">
                <button onclick="confirmAddCollabMembers()" class="flex items-center justify-center gap-2 text-white rounded-full px-6 py-3 text-sm font-semibold shadow-lg" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">
                  Add
                </button>
              </div>
            ` : ''}`;
        }

        async function confirmAddCollabMembers(){
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!id || !meta) return;
          const newContacts = newCollabContactSource().filter(c => addCollabSelected.has(c.id));
          if (!newContacts.length) return;
          meta.members = (meta.members || []).concat(newContacts.map(c => ({ otherUserId: c.otherUserId || null, name: c.name, avatarBg: c.avatarBg, icon: c.icon, photo: c.photo || null, mine: false })));
          queueSaveUserState();
          openCollabMembers();
          const myName = (typeof profileData !== 'undefined' && profileData.name) || 'Someone';
          collabAddMembersRemote(id, meta.name, newContacts).then(ok => {
            if (!ok) { pushInAppNotification('Members not synced', `The people you just added won't see "${meta.name}" until this syncs. Check your connection or Supabase setup.`); return; }
            // Let everyone already in the group know who just joined, and separately notify the new
            // members themselves
            sendGroupSystemEvent(id, `${myName} added ${newContacts.map(c => c.name).join(', ')} to the group`, {
              excludeUserIds: new Set(newContacts.map(c => c.otherUserId).filter(Boolean)),
            });
            newContacts.forEach(c => {
              if (!c.otherUserId) return;
              sendPushTo(c.otherUserId, {
                title: 'Added to a group',
                body: `${myName} added you to "${meta.name}"`,
                tag: 'collab-add-' + id,
                data: { kind: 'collab_add', convoId: id },
              });
            });
          });
        }

        function removeCollabMemberTap(userId, name){
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!id || !meta) return;
          openAppConfirmModal(`Remove ${name}?`, `Remove ${name} from this collaboration?`, 'Remove', function(){
            meta.members = (meta.members || []).filter(m => m.otherUserId !== userId);
            queueSaveUserState();
            openCollabMembers();
            if (userId) {
              collabRemoveMemberRemote(id, userId);
              const myName = (typeof profileData !== 'undefined' && profileData.name) || 'Someone';
              sendGroupSystemEvent(id, `${myName} removed ${name} from the group`);
              sendPushTo(userId, {
                title: 'Removed from a group',
                body: `${myName} removed you from "${meta.name}"`,
                tag: 'collab-remove-' + id,
                data: { kind: 'collab_remove', convoId: id },
              });
            }
          });
        }

        async function toggleCollabMembersCanAdd(){
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!id || !meta) return;
          const next = !meta.membersCanAdd;
          meta.membersCanAdd = next;
          queueSaveUserState();
          openCollabMembers();
          const ok = await collabUpdateMembersCanAddRemote(id, next);
          if (!ok.ok) {
            pushInAppNotification(
              'Setting not synced',
              ok.reason === 'missing_column'
                ? "Your database needs a small update before this setting can be saved -- ask whoever set up your Supabase project to add a `members_can_add` column to the collaborations table."
                : "This didn't save to the server -- try again once you're back online."
            );
          }
        }

        // ---- Collaboration invite link (tap to join) ----
        function buildCollabInviteLink(collabId){
          const key = (convoMeta[collabId] && convoMeta[collabId].inviteKey) || collabInviteKeys[collabId];
          return window.location.origin + window.location.pathname + '?joinCollab=' + encodeURIComponent(collabId) + (key ? '&k=' + encodeURIComponent(key) : '');
        }
        function shareCollabInviteLink(){
          if (window.CW && CW.openInvite) { CW.openInvite(activeConvoId); return; }
          const meta = convoMeta[activeConvoId];
          const link = buildCollabInviteLink(activeConvoId);
          if (navigator.share) {
            navigator.share({ title: meta ? meta.name : 'Stittch collaboration', text: `Join "${(meta && meta.name) || 'this collaboration'}" on Stittch`, url: link }).catch(() => {});
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            (function(b){ return navigator.clipboard.writeText(link).then(() => stitchCopiedOr(b, () => pushInAppNotification('Link copied', 'Invite link copied to your clipboard.'))); })(window.stitchEventBtn && stitchEventBtn()).catch(() => openAppAlertModal(link));
          } else {
            openAppAlertModal(link);
          }
        }

        // Whoever opens this link gets asked to join or cancel (see guestCollabJoinHTML) rather
        // than being added silently
        let pendingCollabJoinId = null;
        let pendingCollabJoinKey = null;
        function checkPendingCollabLinkJoin(){
          let collabId, key = null;
          try {
            const qs = new URLSearchParams(window.location.search || '');
            collabId = qs.get('joinCollab'); key = qs.get('k');
          } catch (err) { return; }
          if (!collabId) return;
          history.replaceState(null, '', window.location.pathname);
          if (convoMeta[collabId]) {
            // Already a member -- just open it.
            if (typeof openConversation === 'function') openConversation(collabId);
            return;
          }
          pendingCollabJoinId = collabId;
          pendingCollabJoinKey = key || null;
          openOverlay('guestCollabJoin');
        }

        async function fetchCollabInvitePreview(collabId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const { data, error } = await sb.rpc('get_collaboration_preview', { p_collab_id: collabId, p_key: pendingCollabJoinKey || null });
            if (error || !data || data.status !== 'ok') return null;
            return data;
          } catch (e) { return null; }
        }

        let guestCollabPreview = null;
        async function openGuestCollabJoinOverlay(){
          guestCollabPreview = await fetchCollabInvitePreview(pendingCollabJoinId);
          const ov = document.getElementById('overlay');
          if (ov && document.getElementById('guest-collab-join-screen')) ov.innerHTML = guestCollabJoinHTML();
        }

        function guestCollabJoinHTML(){
          const name = (guestCollabPreview && guestCollabPreview.name) || 'this collaboration';
          return `
            <div id="guest-collab-join-screen" class="flex-1 flex flex-col items-center justify-center px-8 text-center" style="padding-top:var(--top-safe-pad);">
              <div class="w-16 h-16 rounded-full flex items-center justify-center mb-5 overflow-hidden" style="background:rgba(30,144,255,0.1);color:${NAVY};">${guestCollabPreview && guestCollabPreview.photo ? `<img alt="Profile photo" src="${escapeHtml(safeChatUrl(String(guestCollabPreview.photo)))}" class="w-full h-full object-cover">` : Icon('users','w-7 h-7')}</div>
              <div class="text-xl font-bold font-display mb-2">You're invited to join</div>
              <div class="text-sm text-gray-500 mb-6 leading-relaxed">"${escapeHtml(name)}" wants you to join this collaboration on Stittch.</div>
              <button onclick="submitGuestCollabJoin()" class="w-full max-w-xs font-semibold py-3 rounded-full text-white mb-3" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Join</button>
              <button onclick="cancelGuestCollabJoin()" class="text-sm font-semibold text-gray-400">Cancel</button>
            </div>`;
        }

        async function submitGuestCollabJoin(){
          if (!pendingCollabJoinId) return;
          const collabId = pendingCollabJoinId;
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("Couldn't join right now. Please try again."); return; }
          const { data, error } = await sb.rpc('join_collaboration_by_id', { p_collab_id: collabId, p_key: pendingCollabJoinKey || null });
          if (error || !data || data.status !== 'joined') {
            openAppAlertModal(data && data.status === 'pending' ? 'Request sent. An admin will let you in.' : data && data.status === 'not_found' ? "That invite link isn't valid anymore." : "Couldn't join that collaboration. Please try again.");
            return;
          }
          pendingCollabJoinId = null; pendingCollabJoinKey = null;
          closeOverlay();
          if (typeof loadMyCollaborations === 'function') await loadMyCollaborations();
          if (typeof openConversation === 'function') openConversation(collabId);
        }

        function cancelGuestCollabJoin(fromPopState){
          pendingCollabJoinId = null;
          closeOverlay(fromPopState);
        }

        // ---- General (public) collaborations: discovery, search and join ----
        let generalCollabs = [];
        let generalCollabsLoaded = false;
        let generalCollabsLoading = false;
        let inboxCollabSearchResults = [];
        let inboxCollabSearchSeq = 0;
        let inboxCollabSearchTimer = null;
        let joiningGeneralCollabIds = new Set();

        function rerenderInboxList(){
          const list = document.getElementById('inbox-list');
          if (list && typeof currentTab !== 'undefined' && currentTab === 3) list.innerHTML = inboxContent();
        }

        async function loadGeneralCollabs(force){
          if (generalCollabsLoading || (generalCollabsLoaded && !force)) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          generalCollabsLoading = true;
          try {
            const { data, error } = await sb.rpc('list_general_collaborations', { p_limit: 50, p_offset: 0 });
            if (error) { console.warn('Could not load general collaborations:', error); }
            else { generalCollabs = Array.isArray(data) ? data : []; generalCollabsLoaded = true; }
          } catch (e) { console.warn('Loading general collaborations threw:', e); }
          generalCollabsLoading = false;
          if (inboxFilter === 'collaborations') rerenderInboxList();
        }

        function scheduleInboxCollabSearch(){
          clearTimeout(inboxCollabSearchTimer);
          const q = (inboxSearchQuery || '').trim();
          if (!inboxSearchActive || !q) { inboxCollabSearchResults = []; return; }
          const seq = ++inboxCollabSearchSeq;
          inboxCollabSearchTimer = setTimeout(async () => {
            const sb = getSupabaseClient();
            if (!sb) return;
            try {
              const { data, error } = await sb.rpc('search_general_collaborations', { p_query: q, p_limit: 20 });
              if (seq !== inboxCollabSearchSeq) return;
              inboxCollabSearchResults = (!error && Array.isArray(data)) ? data : [];
              rerenderInboxList();
            } catch (e) {}
          }, 250);
        }

        function generalCollabRowHTML(g){
          const joined = !!g.is_member || collabConvos.some(c => c.id === g.id);
          const joining = joiningGeneralCollabIds.has(g.id);
          const count = Number(g.member_count) || 0;
          const gid = escapeHtml(String(g.id)).replace(/'/g, "\\'");
          return `
            <div class="flex items-center gap-4 px-5 py-4 bg-white">
              <div class="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${g.photo ? `<img alt="Profile photo" src="${escapeHtml(safeChatUrl(String(g.photo)))}" class="w-full h-full object-cover">` : Icon('users','w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] font-semibold text-gray-900 truncate">${escapeHtml(g.name || 'Collaboration')}</div>
                <div class="text-xs text-gray-400 truncate">${count} member${count === 1 ? '' : 's'}${g.description ? ' · ' + escapeHtml(g.description) : ''}</div>
              </div>
              ${joined
                ? `<button onclick="openConversation('${gid}')" class="sx-pill flex-shrink-0">Open</button>`
                : `<button ${joining ? 'disabled' : ''} onclick="joinGeneralCollab('${gid}')" class="sx-pill on flex-shrink-0" style="${joining ? 'opacity:.6;' : ''}">${joining ? 'Joining...' : 'Join'}</button>`}
            </div>`;
        }

        async function joinGeneralCollab(id){
          if (!id || joiningGeneralCollabIds.has(id)) return;
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("Couldn't join right now. Please check your connection."); return; }
          joiningGeneralCollabIds.add(id);
          rerenderInboxList();
          let ok = false, status = '';
          try {
            const { data, error } = await sb.rpc('join_collaboration_by_id', { p_collab_id: id });
            status = data && data.status;
            ok = !error && status === 'joined';
          } catch (e) {}
          joiningGeneralCollabIds.delete(id);
          if (!ok) {
            rerenderInboxList();
            openAppAlertModal(status === 'pending' ? 'Request sent. An admin will let you in.' : status === 'not_found' ? 'That collaboration no longer exists.' : status === 'full' ? 'That collaboration is full.' : "Couldn't join that collaboration. Please try again.");
            return;
          }
          generalCollabs = generalCollabs.map(g => g.id === id ? { ...g, is_member: true, member_count: (Number(g.member_count) || 0) + 1 } : g);
          inboxCollabSearchResults = inboxCollabSearchResults.map(g => g.id === id ? { ...g, is_member: true, member_count: (Number(g.member_count) || 0) + 1 } : g);
          await loadMyCollaborations();
          rerenderInboxList();
          openConversation(id);
        }

        function discoverCollabsSectionHTML(){
          const mine = new Set(collabConvos.map(c => c.id));
          const items = generalCollabs.filter(g => !g.is_member && !mine.has(g.id));
          if (!items.length) return '';
          return `
            <div class="px-5 pt-4 pb-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wide bg-gray-50">Discover collaborations</div>
            ${items.map(generalCollabRowHTML).join('')}`;
        }

        function leaveCollaboration(){
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!id || !meta) return;
          openAppConfirmModal(`Leave "${meta.name}"?`, "You'll no longer see this collaboration's messages, but it stays visible to everyone else.", 'Leave', function(){
            const myId = typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser ? _cachedAuthUser.id : null;
            const myName = (typeof profileData !== 'undefined' && profileData.name) || 'Someone';
            sendGroupSystemEvent(id, `${myName} left the group`);
            if (myId) collabRemoveMemberRemote(id, myId);
            performDeleteConvoChat(id);
          });
        }

        function deleteCollaboration(){
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!id || !meta) return;
          openAppConfirmModal(`Delete "${meta.name}"?`, "This deletes it for everyone. This can't be undone.", 'Delete', function(){
            collabDeleteRemote(id);
            performDeleteConvoChat(id);
          });
        }

        // ---- Collaboration photo/rename/leave/delete ----
        function triggerCollabPhotoUpload(){
          if (window.CW && !CW.guard(activeConvoId, 'edit')) return;
          let input = document.getElementById('collab-photo-input');
          if (!input) {
            input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.id = 'collab-photo-input';
            input.className = 'hidden';
            input.onchange = handleCollabPhotoSelected;
            document.body.appendChild(input);
          }
          input.click();
        }

        function handleCollabPhotoSelected(e){
          const file = e.target.files && e.target.files[0];
          e.target.value = '';
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(ev){
            const img = new Image();
            img.onload = function(){
              const size = 320;
              const canvas = document.createElement('canvas');
              canvas.width = size; canvas.height = size;
              const ctx = canvas.getContext('2d');
              const side = Math.min(img.width, img.height);
              ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
              const id = activeConvoId;
              const meta = convoMeta[id];
              if (!meta) return;
              meta.photo = dataUrl;
              const entry = collabConvos.find(c => c.id === id);
              if (entry) entry.photo = dataUrl;
              keepGroupPhoto(id, dataUrl);
              queueSaveUserState();
              renderConvoProfile();
              if (currentTab === 3) renderInboxTab();
              collabUpdatePhotoRemote(id, dataUrl).then(async ok => {
                if (ok || await collabUpdatePhotoRemote(id, dataUrl)) return;
                pushInAppNotification('Photo not saved', "The group photo could not be saved for everyone. Check your connection and add it again.");
              });
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(file);
        }

        function renameCollaboration(){
          if (window.CW && !CW.guard(activeConvoId, 'edit')) return;
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!meta) return;
          openAppPromptModal('Rename collaboration', meta.name || '', function(typed){
            const newName = String(typed || '').trim();
            if (!newName || newName === meta.name) return;
            meta.name = newName;
            const entry = collabConvos.find(c => c.id === id);
            if (entry) entry.name = newName;
            queueSaveUserState();
            renderConvoProfile();
            const headerName = document.getElementById('chat-header-name');
            if (headerName) { headerName.textContent = convoDisplayName(meta); headerName.classList.toggle('cv-long-name', headerName.textContent.length > 20); }
            if (currentTab === 3) renderInboxTab();
            collabUpdateNameRemote(id, newName);
          }, { placeholder: 'Collaboration name' });
        }

        function editCollabDescription(){
          if (window.CW && !CW.guard(activeConvoId, 'edit')) return;
          const id = activeConvoId;
          const meta = convoMeta[id];
          if (!meta) return;
          openAppPromptModal('Collaboration description', meta.description || '', function(typed){
            const newDescription = String(typed || '').trim();
            if (newDescription === (meta.description || '')) return;
            meta.description = newDescription;
            queueSaveUserState();
            renderConvoProfile();
            collabUpdateDescriptionRemote(id, newDescription);
          }, { multiline: true, placeholder: 'What is this collaboration about?' });
        }

        // ---- Inbox tab render (primary/requests/collabs) ----
        function newMessageHTML(){
          const gradientBg = `background:rgba(0,0,0,0.5);`;
          // Same header as the other pages: back arrow + title on phones, the "Messaging | Select network" breadcrumb bar on desktop; search icon on the right
          // The header sits inside the scrolling list (display:contents wrapper), so it slides away and back like other pages
          const header = `
            <div class="nm-head nm-head-in">
              ${overlayHeader('Select network', '20px', 'closeOverlay()', null, { hideOnScroll: true, deskCrumb: [['Messaging', 'closeOverlay()'], ['Select network']] })}
            </div>`;
          return `
            <div class="flex-1 overflow-y-auto px-5">
              ${header}
              <div class="nm-searchbar pt-3 pb-3">
                <div class="flex items-center gap-2.5 bg-gray-100 text-gray-500 rounded-full px-4 py-2.5 text-sm">
                  ${Icon('search','w-4 h-4')}
                  <input id="new-message-search-input" type="text" value="${escapeHtml(newMessageSearchQuery)}" oninput="onNewMessageSearchInput(this.value)" placeholder="Search contacts..." class="flex-1 min-w-0 bg-transparent outline-none text-gray-800" autocomplete="off">
                </div>
              </div>
              <div class="divide-y divide-gray-100 border-b border-gray-100 pb-2 mb-2">
                ${newMessageContactRow('users', gradientBg, 'New collaboration', "openNewCollaboration()", 'Work on something together')}
              </div>
              <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-2 pb-1">Connections</div>
              <div class="divide-y divide-gray-100 pb-6" id="new-message-contacts-list">
                ${newMessageContactList()}
              </div>
            </div>`;
        }

        // Arrow in the inbox pill: closes the open chat and leaves just the Messaging page
        function inboxCloseChat(){
          try { if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'conversation') closeConversationOverlay(); } catch(e){}
        }
        window.inboxCloseChat = inboxCloseChat;

        // Phones: hold a chat and its actions show as icons in the top bar, the same as holding a message
        function inboxSelectBarHTML(){
          const sel = Array.from(selectedConvos).map(chatRowOf).filter(Boolean), own = selectedOwnChats();
          const n = selectedConvos.size, unpin = sel.length > 0 && sel.every(c => c.pinned);
          const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
          const ic = (fn, d, label) => `<button type="button" class="ibx-ic" onclick="${fn}" title="${label}" aria-label="${label}">${svg(d)}</button>`;
          return `<div class="ibx-sel">
            <button type="button" class="ibx-ic" onclick="cancelInboxSelect()" title="Cancel" aria-label="Cancel">${IconBold('back', 'w-5 h-5')}</button>
            <span class="ibx-n" aria-label="${n} selected">${n}</span><span style="flex:1"></span>
            ${ic("handleInboxAction('pin')", '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>' + (unpin ? '<path d="M5 5l14 14"/>' : ''), unpin ? 'Unpin' : 'Pin')}
            ${sel.some(c => c.unread && !c.read) ? ic("handleInboxAction('read')", '<path d="M2.500 12.500l4 4L14 8M10.500 15l1.500 1.500L20.500 8"/>', 'Mark as read') : ''}
            ${own ? '' : ic("inboxAsk('block')", '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', 'Block')}
            ${ic("inboxAsk('delete')", '<path d="M4 7h16M9 7V4.500h6V7M18 7l-1 13H7L6 7"/>', 'Delete')}
          </div>`;
        }
        // One tap is easy to do by mistake, so delete and block ask first
        function inboxAsk(kind){
          const n = selectedConvos.size; if (!n) return;
          const c = chatRowOf(Array.from(selectedConvos)[0]), who = n === 1 && c ? (c.name || 'this chat') : n + ' chats';
          // Festus and Drafts only leave the list: what is inside them is kept
          if (kind === 'delete' && n === 1 && c && c.own) return openAppConfirmModal(`Remove ${who} from your list?`, c.keep, 'Delete', () => handleInboxAction('delete'), 'trash');
          if (kind === 'delete') openAppConfirmModal(n === 1 ? 'Delete this chat?' : 'Delete ' + n + ' chats?', n === 1 ? `Your chat with ${who} will be removed from your list.` : 'They will be removed from your list.', 'Delete', () => handleInboxAction('delete'), 'trash');
          else openAppConfirmModal(n === 1 ? `Block ${who}?` : 'Block these people?', 'They will not be able to message you or see your posts. You can unblock them in Settings.', 'Block', () => handleInboxAction('block'), 'block');
        }

        // A row in the list: a normal chat, or one of your own two (Festus and Drafts, kept in tutor-chat.js)
        function chatRowOf(id){ const own = window.CL && CL.row(id); if (own) return own; const f = findConvoAndArray(id); return f && f.arr[f.idx]; }
        function selectedOwnChats(){ return !!window.CL && Array.from(selectedConvos).some(id => CL.row(id)); }
        // The computer's menu for selected chats: delete and block ask first, the same as on a phone
        function inboxMenuAct(action){
          if (!selectedConvos.size || (action !== 'delete' && action !== 'block')) return handleInboxAction(action);
          inboxMenuOpen = false; renderInboxTab(); inboxAsk(action);
        }

        function inboxTitlebarRowHTML(){
          return `
            <div id="inbox-titlebar-row" class="relative flex items-center justify-between">
              ${selectMode && window.innerWidth < 1100 ? inboxSelectBarHTML() : selectMode ? `
                <button onclick="cancelInboxSelect()" class="text-sm font-semibold text-gray-600">Cancel</button>
                <div class="text-sm font-semibold grad-text">${selectedConvos.size} selected</div>
                <button onclick="toggleInboxActionsMenu()" class="w-10 h-10 flex items-center justify-center">${gradIcon('<svg viewBox="0 0 24 24" class="w-6 h-6" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.35" fill="currentColor" stroke="none"/></svg>')}</button>
              ` : `
                ${window.innerWidth >= 1100
                  ? `<div class="ws-hdr ws-hdr-s ws-hdr-inbox"><div class="ws-crumb"><button type="button" onclick="switchTab(0)">Feed</button><i>|</i><b>Messaging</b></div></div>`
                  : `<h1 id="inbox-username-el" class="mg-title text-base font-bold font-display grad-text whitespace-nowrap">Messaging</h1>`}
                <div class="mg-duo mg-duo1 flex-shrink-0">
                  ${window.innerWidth < 1100 ? `<button id="inbox-pin-btn" onclick="inboxPinnedTap()" title="Pinned chats" aria-label="Pinned chats" aria-pressed="${inboxViewFilter === 'pinned'}"><svg viewBox="0 0 24 24" width="24" height="24" fill="${inboxViewFilter === 'pinned' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg></button>` : `<button id="inbox-filter-btn" onclick="toggleInboxFilterMenu()" title="Menu" aria-label="Menu"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 6.5h14M5 12h8M5 17.5h14"/></svg></button>`}
                </div>
              `}
            </div>`;
        }

        // "General" counts unread direct chats and collaborations
        function generalUnreadCount(){
          return [...primaryConvos, ...collabConvos].filter(c => c.unread && !c.read).reduce((n, c) => n + (c.unreadCount || 1), 0) + (window.TC ? TC.unread() : 0);
        }

        function inboxFilterBarRowHTML(){
          const pill = (key, label, on, onclick) => `<button onclick="${onclick}" ${on ? 'data-pill-active="1"' : ''} class="filter-pill flex-shrink-0 ${on ? 'on' : ''}">${label}</button>`;
          const out = [];
          const unreadOn = inboxViewFilter === 'unread';
          inboxFilters.forEach(([key,label,count]) => {
            const effectiveCount = key === 'requests' ? requestConvos.length
              : key === 'collaborations' ? collabConvos.filter(c => c.unread && !c.read).reduce((n, c) => n + (c.unreadCount || 1), 0)
              : key === 'general' ? 0
              : count;
            const on = !unreadOn && !(inboxViewFilter === 'pinned' && window.innerWidth < 1100) && inboxFilter === key;
            out.push(pill(key, `${label}${effectiveCount ? ` <span class="mg-pc">${effectiveCount > 99 ? '99+' : effectiveCount}</span>` : ''}`, on, `inboxFilterTab('${key}')`));
            // Unread sits right after General and carries the count of new messages
            if (key === 'general') { const u = generalUnreadCount(); out.push(pill('unread', `Unread${u ? ` <span class="mg-pc">${u > 99 ? '99+' : u}</span>` : ''}`, unreadOn, "inboxFilterTab('unread')")); }
          });
          return out.join('');
        }

        // Tapping into a conversation (or any other action that flips a convo's read/unread flag)
        // used to only refresh #inbox-list
        function refreshInboxFilterBar(){
          const row = document.getElementById('inbox-filterbar-row');
          if (row) row.innerHTML = inboxFilterBarRowHTML();
        }

        // Collapse duplicate Sent entries for the same person (already saved from earlier runs).
        function dedupeSentRequestConvos(){
          const seen = new Set();
          for (let i = 0; i < sentRequestConvos.length; i++) {
            const k = sentRequestConvos[i].otherUserId;
            if (!k) continue;
            if (seen.has(k)) { sentRequestConvos.splice(i, 1); i--; } else seen.add(k);
          }
        }

        // Puts the filter pills back where they were, then nudges the selected pill fully into view
        // (e.g. tapping "Requests" at the right edge no longer jumps the row back to the start).
        let inboxPillNudge = false;
        function restoreInboxPillScroll(prevLeft, nudge){
          const row = document.getElementById('inbox-filterbar-row');
          if (!row) return;
          // keep the row where it was scrolled, then bring the tapped pill fully into view
          if (typeof prevLeft === 'number') row.scrollLeft = prevLeft;
          // Only bring the selected pill into view right after tapping a pill; background refreshes must leave the row where the finger left it
          if (!nudge) return;
          const active = row.querySelector('[data-pill-active="1"]');
          if (!active) return;
          const rowRect = row.getBoundingClientRect();
          const pillRect = active.getBoundingClientRect();
          const pad = 20;
          if (pillRect.right > rowRect.right - pad) row.scrollLeft += pillRect.right - rowRect.right + pad;
          else if (pillRect.left < rowRect.left + pad) row.scrollLeft -= rowRect.left - pillRect.left + pad;
        }

        // If one list can't be drawn, Messaging still opens (on All) instead of leaving the last page on screen
        function renderInboxTab(){
          try { return drawInboxTab(); } catch (e) {
            console.error('Messaging could not be drawn:', e);
            if (inboxFilter === 'general') throw e;
            inboxFilter = 'general'; inboxViewFilter = 'all';
            return drawInboxTab();
          }
        }
        function drawInboxTab(){
          dedupeSentRequestConvos();
          // Background updates (realtime messages, request loaders, state sync) call this at any
          // time
          if (typeof currentTab !== 'undefined' && currentTab !== 3) return;
          syncAllConvoPreviewsFromMessages();
          // Who is verified is asked for at most every half minute; the list redraws only if it changed
          if (typeof refreshVerifiedUsers === 'function') Promise.resolve(refreshVerifiedUsers()).then(changed => {
            if (!changed) return;
            const l = document.getElementById('inbox-list'); if (l && currentTab === 3) l.innerHTML = inboxContent();
            const v = document.getElementById('chat-header-vb'); if (v && activeConvoId) v.innerHTML = chatVerifiedBadge(convoMeta[activeConvoId]);
          }).catch(() => {});
          const prevInboxScreenEl = document.getElementById('screen');
          const prevInboxScrollTop = prevInboxScreenEl ? prevInboxScreenEl.scrollTop : 0;
          // Chats that only have the placeholder name fetch the person's real name from their profile
          try {
            window.__nameHydrating = window.__nameHydrating || {};
            convoArrays().flat().forEach(c => {
              if (c && c.otherUserId && (!c.name || c.name === 'Stittch member' || c.name === 'Stitch member') && !window.__nameHydrating[c.id]) {
                window.__nameHydrating[c.id] = 1;
                refreshConvoAvatarFromProfile(c.id);
              }
            });
          } catch (e) {}
          // Remember how far the filter pills were scrolled so a re-render doesn't snap them back to "General"
          const prevPillRowEl = document.getElementById('inbox-filterbar-row');
          const prevPillScrollLeft = prevPillRowEl ? prevPillRowEl.scrollLeft : null;
          // Typing in the search bar must survive a background refresh
          const searchEl = document.getElementById('inbox-search-input'), searchCaret = searchEl && document.activeElement === searchEl ? searchEl.selectionStart : null;
          document.getElementById('screen').innerHTML = `
            <div id="inbox-titlebar" class="sticky top-0 z-20 px-5 pb-3 border-b border-gray-100" style="padding-top:var(--top-safe-pad);background:#f9fafb;">
              ${inboxTitlebarRowHTML()}
              ${inboxMenuOpen ? `<div onclick="closeInboxActionsMenu()" onwheel="closeInboxActionsMenu()" ontouchmove="closeInboxActionsMenu()" class="fixed inset-0 z-10"></div>${notifActionsDropdownHTML('inboxMenuAct', { showBlock: !selectedOwnChats(), sheetToggle: 'closeInboxActionsMenu' })}` : ''}
            </div>
            <div id="inbox-searchbar" class="sticky z-10 bg-gray-50 px-5 pt-4" style="padding-bottom:8px;">
              ${(inboxSearchActive || window.innerWidth >= 1100) ? `
                <div class="mg-search${inboxSearchActive ? ' sx-on' : ''}">
                  ${Icon('search','w-4 h-4')}
                  <input id="inbox-search-input" onfocus="activateInboxSearch()" type="text" value="${escapeHtml(inboxSearchQuery)}" oninput="onInboxSearchInput(this.value)" placeholder="${window.innerWidth >= 1100 && !inboxSearchActive ? 'Search chats' : 'Search people and collaborations'}" class="flex-1 min-w-0 bg-transparent outline-none text-gray-800" autocomplete="off">
                  ${inboxSearchActive ? `<button onclick="deactivateInboxSearch()" class="sx-cancel text-xs font-semibold flex-shrink-0" style="color:${NAVY};">Cancel</button>` : ''}
                </div>
              ` : `
                <button onclick="activateInboxSearch()" class="mg-search text-left">
                  ${Icon('search','w-4 h-4')}<span>Search people and collaborations</span>
                </button>
              `}
            </div>
            <div id="inbox-filterbar" class="sticky z-10 bg-gray-50 px-5 pb-3 border-b border-gray-100${inboxSearchActive ? ' sx-off' : ''}">
              <div class="mg-pills pill-bleed flex gap-2 overflow-x-auto no-scrollbar pb-1" id="inbox-filterbar-row">${inboxFilterBarRowHTML()}</div>
            </div>
            <div class="mg-list" id="inbox-list">${inboxContent()}</div>`;
          stickBarsStack(['inbox-titlebar','inbox-searchbar','inbox-filterbar']);
          setupInboxBarsHide();
          if (searchCaret !== null && inboxSearchActive) { const si = document.getElementById('inbox-search-input'); if (si) { si.focus(); try { si.setSelectionRange(searchCaret, searchCaret); } catch (e) {} } }
          sxFabs();
          restoreInboxPillScroll(prevPillScrollLeft, inboxPillNudge); inboxPillNudge = false;
          if (prevInboxScrollTop) {
            const restoredScreenEl = document.getElementById('screen');
            if (restoredScreenEl) {
              restoredScreenEl.scrollTop = prevInboxScrollTop;
            }
          }
          if (inboxMenuOpen) {
            const screenEl = document.getElementById('screen');
            if (screenEl) {
              const anchor = screenEl.scrollTop;
              let armed = false;
              setTimeout(() => { armed = true; }, 300);
              const onScroll = () => {
                if (armed && Math.abs(screenEl.scrollTop - anchor) > 4) {
                  screenEl.removeEventListener('scroll', onScroll);
                  if (inboxMenuOpen) toggleInboxActionsMenu();
                }
              };
              screenEl.addEventListener('scroll', onScroll, { passive: true });
            }
          }
        }

        // ---- Conversation selection + long-press actions ----
        function cancelInboxSelect(){
          selectMode = false;
          selectedConvos.clear();
          renderInboxTab();
        }

        // Close-only, so repeated touchmove/wheel events from a scroll can't flip the menu back open
        function closeInboxActionsMenu(){ if (inboxMenuOpen) toggleInboxActionsMenu(); }

        function toggleInboxActionsMenu(){
          inboxMenuOpen = !inboxMenuOpen;
          renderInboxTab();
        }

        function convoLongPressSelect(id){
          selectMode = true;
          selectedConvos.add(id);
          renderInboxTab();
        }
        function convoTap(id){
          if (selectMode){
            if (selectedConvos.has(id)) selectedConvos.delete(id); else selectedConvos.add(id);
            if (!selectedConvos.size && window.innerWidth < 1100) selectMode = false;
            renderInboxTab();
          } else {
            if (window.CL && CL.row(id)) return CL.open(id);
            openConversation(id);
          }
        }

        function convoArrays(){ return [primaryConvos, requestConvos, collabConvos]; }
        // One chat per person: if the same person ends up with more than one direct conversation (for
        // example one started by sharing a post and one by a call), keep a single row for them
        function dedupeDirectConvos(){
          try {
            [primaryConvos, requestConvos].forEach(arr => {
              const seen = new Map();
              const nameOf = (c) => String(c.name || c.username || '').trim().toLowerCase();
              // a chat with no user id yet (e.g. started from a shared post) joins the one with the same name
              const idByName = new Map();
              arr.forEach(c => { if (c && c.otherUserId && nameOf(c) && !idByName.has(nameOf(c))) idByName.set(nameOf(c), c.otherUserId); });
              for (let i = 0; i < arr.length; i++) {
                const c = arr[i];
                if (!c || c.icon === 'users' || c.isGroup || c.collab || c.meeting) continue;
                const uid = c.otherUserId || idByName.get(nameOf(c));
                const key = uid ? 'u:' + uid : (nameOf(c) ? 'n:' + nameOf(c) : null);
                if (!key) continue;
                if (!seen.has(key)) { seen.set(key, i); continue; }
                const keepIdx = seen.get(key);
                let keep = arr[keepIdx], drop = c;
                // never drop the chat that is open right now
                const activeId = (typeof activeConvoId !== 'undefined') ? activeConvoId : null;
                const preferDrop = (drop.id === activeId && keep.id !== activeId)
                  || (keep.id !== activeId && String(drop.id).indexOf('dm-') === 0 && String(keep.id).indexOf('dm-') !== 0);
                const isPh = (x) => !x.preview || x.preview === 'You are now connected';
                const preferDrop2 = preferDrop || (keep.id !== activeId && isPh(keep) && !isPh(drop));
                if (preferDrop2) { const t = keep; keep = drop; drop = t; arr[keepIdx] = keep; }
                if (drop.preview && keep.preview !== drop.preview && !keep.preview) keep.preview = drop.preview;
                if (!keep.otherUserId && drop.otherUserId) keep.otherUserId = drop.otherUserId;
                if (!keep.photo && drop.photo) keep.photo = drop.photo;
                if (!keep.username && drop.username) keep.username = drop.username;
                if (drop.pinned) keep.pinned = true;
                if (drop.unread && !drop.read) { keep.unread = true; keep.read = false; keep.unreadCount = (keep.unreadCount || 0) + (drop.unreadCount || 1); }
                arr.splice(i, 1); i--;
              }
            });
          } catch (e) {}
        }

        let cachedNetworkCount = null;
        let networkCountKickAt = 0;
        let networkCountRequestSeq = 0;
        let networkCountFirstAttemptAt = null;
        let networkCountRetryTimer = null;
        function networkConnectionCount(){
          if (cachedNetworkCount !== null) return cachedNetworkCount;
          // Not confirmed by the server yet: show what My Network itself lists (the same chats), and keep trying
          const local = convoArrays().flat().filter(c => c.network && c.icon !== 'users').length;
          if (Date.now() - networkCountKickAt > 8000) { networkCountKickAt = Date.now(); setTimeout(() => { try { refreshNetworkCount(); } catch (e) {} }, 0); }
          if (local > 0) return local;
          if (!networkCountFirstAttemptAt || (Date.now() - networkCountFirstAttemptAt) < 6000) return '\u00b7\u00b7\u00b7';
          return 0;
        }

        // Repaints every place the network/post counts show, right now: the profile numbers in place and
        // the My Network list if it is open. Called the moment anything about connections changes.
        function paintNetworkLive(){
          try {
            const n = document.getElementById('profile-network-count-el');
            if (n) { const v = String(networkConnectionCount()); if (n.textContent !== v) n.textContent = v; }
            const pc = document.getElementById('profile-posts-count-el');
            if (pc && typeof myPostsCount === 'function') { const v = String(myPostsCount()); if (pc.textContent !== v) pc.textContent = v; }
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'myContacts' && typeof myContactsHTML === 'function') {
              const ov = document.getElementById('overlay');
              if (ov) {
                const sc = ov.querySelector('.overflow-y-auto'); const top = sc ? sc.scrollTop : 0;
                ov.innerHTML = myContactsHTML();
                const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top;
              }
            }
          } catch (e) {}
        }
        // Safety net: while the Profile tab is showing, the numbers can never lag more than a second
        setInterval(() => { try { if (!document.hidden && typeof currentTab !== 'undefined' && currentTab === 4) paintNetworkLive(); } catch (e) {} }, 1000);

        async function refreshNetworkCount(retryDelayMs){
          const sb = getSupabaseClient();
          if (!sb) return;
          if (!networkCountFirstAttemptAt) networkCountFirstAttemptAt = Date.now();
          if (networkCountRetryTimer) { clearTimeout(networkCountRetryTimer); networkCountRetryTimer = null; }
          const mySeq = ++networkCountRequestSeq;
          const scheduleRetry = () => {
            const delay = Math.min(retryDelayMs ? retryDelayMs * 2 : 3000, 30000);
            networkCountRetryTimer = setTimeout(() => refreshNetworkCount(delay), delay);
          };
          try {
            const me = await getCachedAuthUser();
            if (!me) { scheduleRetry(); return; }
            const [{ data: fromRows, error: fromErr }, { data: toRows, error: toErr }] = await Promise.all([
              sb.from(CONNECTION_REQUESTS_TABLE).select('to_user').eq('from_user', me.id).eq('status', 'accepted'),
              sb.from(CONNECTION_REQUESTS_TABLE).select('from_user').eq('to_user', me.id).eq('status', 'accepted'),
            ]);
            if (mySeq !== networkCountRequestSeq) return;
            if (fromErr || toErr) { console.warn('Refreshing network count failed:', fromErr || toErr); scheduleRetry(); return; }
            const ids = new Set([
              ...(fromRows || []).map(r => r.to_user),
              ...(toRows || []).map(r => r.from_user),
            ]);
            cachedNetworkCount = ids.size;
            paintNetworkLive();
            if (currentTab === 4 && typeof renderProfile === 'function') renderProfile();
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'careerAnalytics' && typeof careerAnalyticsHTML === 'function') {
              const ov = document.getElementById('overlay');
              if (ov) ov.innerHTML = careerAnalyticsHTML();
            }
          } catch (e) { console.warn('Refreshing network count failed:', e); scheduleRetry(); }
        }

        function isUserInMyNetwork(userId){
          if (!userId) return false;
          if (typeof confirmedConnectionIds !== 'undefined' && confirmedConnectionIds.has(userId)) return true;
          return convoArrays().flat().some(c => c.network && (((convoMeta[c.id] && convoMeta[c.id].otherUserId) || c.otherUserId) === userId));
        }
        // The same person can show up as two chat rows (the connection row and the message chat), and older saved
        // rows may not carry the user id. My Network lists them by the "network" flag, so the banner must agree.
        function isConvoPersonInMyNetwork(convoId, meta){
          const all = convoArrays().flat();
          const self = all.find(c => c && c.id === convoId);
          if (self && self.network) return true;
          if (!meta) return false;
          const nm = String(meta.name || '').trim().toLowerCase(), un = String(meta.username || '').trim().toLowerCase();
          return all.some(c => {
            if (!c || !c.network || c.icon === 'users' || c.id === convoId) return false;
            const m = convoMeta[c.id] || {};
            const cn = String(c.name || m.name || '').trim().toLowerCase(), cu = String(c.username || m.username || '').trim().toLowerCase();
            return (un && (cu === un || cn === un)) || (nm && (cn === nm || cu === nm));
          });
        }

        // The connections table is the source of truth. A chat can exist on this device without the local
        // "network" flag (for example one started by a message), which made the invite banner show again for
        // someone who is already connected. This checks the table once per person and remembers the answer.
        const confirmedConnectionIds = new Set();
        const connectionCheckState = {};
        const connectionEverChecked = new Set();   // userId -> 'pending' | 'done'
        function verifyConnectionWith(userId, force){
          if (!userId) return;
          if (connectionCheckState[userId] === 'pending') return;
          if (connectionCheckState[userId] && !force) return;
          const firstCheck = !connectionCheckState[userId];
          connectionCheckState[userId] = 'pending';
          let firstCheck_changed = false;
          (async () => {
            try {
              const sb = getSupabaseClient();
              const myId = await getCurrentUserId();
              if (!sb || !myId) throw new Error('no user');
              const [a, b] = await Promise.all([
                sb.from(CONNECTION_REQUESTS_TABLE).select('id').eq('from_user', myId).eq('to_user', userId).eq('status', 'accepted').limit(1),
                sb.from(CONNECTION_REQUESTS_TABLE).select('id').eq('from_user', userId).eq('to_user', myId).eq('status', 'accepted').limit(1),
              ]);
              if (a.error || b.error) throw (a.error || b.error);
              if ((a.data && a.data.length) || (b.data && b.data.length)) {
                confirmedConnectionIds.add(userId);
                firstCheck_changed = true;
                // Mend the local chat rows so the rest of the app agrees
                try { convoArrays().flat().forEach(c => { if (c && c.otherUserId === userId) c.network = true; }); } catch (e) {}
                try { for (let i = requestConvos.length - 1; i >= 0; i--) if (requestConvos[i].otherUserId === userId) requestConvos.splice(i, 1); } catch (e) {}
                try { queueSaveUserState(); } catch (e) {}
              }
              connectionCheckState[userId] = 'done';
            } catch (e) {
              connectionCheckState[userId] = 'done';   // could not check (offline): fall back to what we know
            }
            connectionEverChecked.add(userId);
            if (firstCheck || firstCheck_changed) {
              try { if (typeof refreshConvoConnectBanner === 'function') refreshConvoConnectBanner(); } catch (e) {}
              try { if (typeof refreshInboxFilterBar === 'function') refreshInboxFilterBar(); } catch (e) {}
            }
          })();
        }
        // While an invite banner is on screen, keep asking the connections table. The moment either side accepts,
        // the banner turns into "You are now connected" and slides away, whatever the local lists say.
        setInterval(() => {
          try {
            const el = document.getElementById('convo-connect-banner');
            if (!el || el.classList.contains('ccb-done') || document.visibilityState === 'hidden') return;
            const meta = (typeof convoMeta !== 'undefined' && activeConvoId) ? convoMeta[activeConvoId] : null;
            if (meta && meta.otherUserId) verifyConnectionWith(meta.otherUserId, true);
          } catch (e) {}
        }, 3000);

        // Whether *I* currently have an outgoing connection request pending to this person
        function isConnectionRequestPendingTo(userId){
          if (!userId) return false;
          return sentRequestConvos.some(c => c.otherUserId === userId);
        }

        // Keeps any currently-open "other person's network" list (and its cache) lined up with
        // reality whenever a connection is accepted, sent, cancelled, or declined
        function syncNetworkConnectionStates(){
          if (typeof viewedProfile !== 'undefined' && viewedProfile && viewedProfile.id) {
            const nowConnected = isUserInMyNetwork(viewedProfile.id);
            const nowSent = !nowConnected && isConnectionRequestPendingTo(viewedProfile.id);
            let changed = false;
            if (nowConnected && !viewedProfile.connected) { viewedProfile.connected = true; viewedProfile.requestSent = false; changed = true; }
            else if (!nowConnected && !viewedProfile.connected && viewedProfile.requestSent !== nowSent && viewedProfile.loaded) { viewedProfile.requestSent = nowSent; changed = true; }
            if (changed && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'personProfile' && typeof renderPersonProfile === 'function') renderPersonProfile();
          }
          if (typeof viewedProfile !== 'undefined' && viewedProfile && Array.isArray(viewedProfile.network)) {
            viewedProfile.network.forEach(m => {
              m.connected = isUserInMyNetwork(m.id);
              m.requestSent = isConnectionRequestPendingTo(m.id);
            });
          }
          if (typeof personProfileCache !== 'undefined') {
            Object.keys(personProfileCache).forEach(id => {
              const entry = personProfileCache[id];
              if (entry && entry.network && Array.isArray(entry.network.network)) {
                entry.network.network.forEach(m => {
                  m.connected = isUserInMyNetwork(m.id);
                  m.requestSent = isConnectionRequestPendingTo(m.id);
                });
              }
            });
          }
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'personNetwork' && typeof personNetworkHTML === 'function') {
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = personNetworkHTML();
          }
          // Connections just changed: posts that were held back as "stranger" videos may belong now
          if (typeof feedRefreshForNetworkChange === 'function') feedRefreshForNetworkChange();
        }

        // ---- Server-truth reconcile for the network ----
        let networkReconcileSeq = 0;
        function hasRecentLocalConnection(userId){
          const now = Date.now();
          return convoArrays().flat().some(c => c.otherUserId === userId && c._localAt && (now - c._localAt) < 20000);
        }
        async function reconcileNetworkWithServer(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const seq = ++networkReconcileSeq;
            const [a, b] = await Promise.all([
              sb.from(CONNECTION_REQUESTS_TABLE).select('to_user').eq('from_user', me.id).eq('status', 'accepted'),
              sb.from(CONNECTION_REQUESTS_TABLE).select('from_user').eq('to_user', me.id).eq('status', 'accepted'),
            ]);
            if (seq !== networkReconcileSeq) return;
            if (a.error || b.error || !Array.isArray(a.data) || !Array.isArray(b.data)) return;
            const acceptedIds = new Set([...a.data.map(r => r.to_user), ...b.data.map(r => r.from_user)]);
            const staleIds = new Set();
            convoArrays().forEach(arr => {
              for (let i = arr.length - 1; i >= 0; i--) {
                const c = arr[i];
                if (!c.network || c.icon === 'users' || !c.otherUserId) continue;
                if (acceptedIds.has(c.otherUserId)) continue;
                if (c._localAt && (Date.now() - c._localAt) < 20000) continue;
                // Never pull the chat you have open (or one with message history) out from under you
                if (activeConvoId === c.id || (conversationMessages[c.id] && conversationMessages[c.id].length)) continue;
                arr.splice(i, 1);
                delete convoMeta[c.id];
                staleIds.add(c.otherUserId);
              }
            });
            if (typeof discoverPeople !== 'undefined') {
              discoverPeople.forEach(p => { if (p.connected && !acceptedIds.has(p.id) && !hasRecentLocalConnection(p.id)) staleIds.add(p.id); });
            }
            if (typeof viewedProfile !== 'undefined' && viewedProfile && viewedProfile.connected && !acceptedIds.has(viewedProfile.id) && !hasRecentLocalConnection(viewedProfile.id)) {
              staleIds.add(viewedProfile.id);
            }
            const countChanged = cachedNetworkCount !== acceptedIds.size;
            cachedNetworkCount = acceptedIds.size;
            paintNetworkLive();
            if (!staleIds.size) { if (countChanged && currentTab === 4 && typeof renderProfile === 'function') renderProfile(); return; }
            staleIds.forEach(id => { if (typeof markUserDisconnectedLocally === 'function') markUserDisconnectedLocally(id); });
            queueSaveUserState();
            renderInboxTab();
            if (currentTab === 4 && typeof renderProfile === 'function') renderProfile();
          } catch (e) { console.warn('Reconciling network failed:', e); }
        }

        function findConvoAndArray(id){
          for (const arr of convoArrays()){
            const idx = arr.findIndex(c => c.id === id);
            if (idx !== -1) return { arr, idx };
          }
          return null;
        }

        function handleInboxAction(action){
          inboxMenuOpen = false;
          if (!selectedConvos.size){
            renderInboxTab();
            openAppAlertModal('Tap and hold a conversation to select it first.');
            return;
          }
          const ids = Array.from(selectedConvos);
          if (action === 'delete'){
            // Out of the list until something new is said in it. The person stays in your network
            ids.forEach(id => {
              if (window.CL) CL.hide(id);
              const found = findConvoAndArray(id);
              if (found) { const c = found.arr[found.idx]; c.pinned = false; c.read = true; c.unreadCount = 0; c.mentioned = false; }
            });
          } else if (action === 'pin'){
            const allPinned = ids.every(id => { const c = chatRowOf(id); return !c || c.pinned; });
            ids.forEach(id => {
              if (window.CL && CL.row(id)) { CL.pin(id, !allPinned); return; }
              const found = findConvoAndArray(id);
              if (found) found.arr[found.idx].pinned = !allPinned;
            });
            primaryConvos.sort((a,b) => (b.pinned?1:0) - (a.pinned?1:0));
            requestConvos.sort((a,b) => (b.pinned?1:0) - (a.pinned?1:0));
            collabConvos.sort((a,b) => (b.pinned?1:0) - (a.pinned?1:0));
          } else if (action === 'read'){
            ids.forEach(id => {
              if (window.CL && CL.row(id)) { CL.read(id); return; }
              const found = findConvoAndArray(id);
              if (found) { found.arr[found.idx].read = true; found.arr[found.idx].unreadCount = 0; found.arr[found.idx].mentioned = false; }
            });
          } else if (action === 'block'){
            const names = new Set(ids.map(id => { const f = findConvoAndArray(id); return f && f.arr[f.idx].name; }));
            names.forEach(name => { if (name) blockAccount(name); });
            convoArrays().forEach(arr => {
              for (let i = arr.length - 1; i >= 0; i--){
                if (names.has(arr[i].name)) arr.splice(i, 1);
              }
            });
          }
          selectMode = false;
          selectedConvos.clear();
          queueSaveUserState();   // pins and deletes used to wait for some other change before they were saved
          renderInboxTab();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
        }

        function inboxFilterTab(key){
          // "Meetings" shows Live / Scheduled + your meetings right here under the tab (no extra page)
          if (key === 'meetings') key = 'general';
          inboxFilter = key === 'unread' ? 'general' : key;
          inboxPillNudge = true;
          inboxViewFilter = key === 'unread' ? 'unread' : 'all';
          renderInboxTab();
        }

        // Test/reviewer account only: drops any chat where a real user wrote to it (nothing from the
        // test account itself in it), so the inbox never shows someone else's data.
        function purgeTestAccountForeignConvos(){
          if (!isStitchTestAccount()) return;
          [primaryConvos, requestConvos].forEach(arr => {
            if (!Array.isArray(arr)) return;
            for (let i = arr.length - 1; i >= 0; i--) {
              const id = arr[i] && arr[i].id;
              if (!id || String(id).indexOf('dm-') !== 0) continue;
              const mine = (conversationMessages[id] || []).some(m => m && m.from === 'me');
              if (!mine) { arr.splice(i, 1); delete conversationMessages[id]; }
            }
          });
        }


        // Chats you used most recently sit at the top and stay there. The order comes from the time of the last
        // message or call event, so background refreshes (which rebuild the lists) can no longer shuffle the rows.
        function sortConvosByRecentActivity(arr){
          const lastByPerson = {}, lastById = {};
          try {
            Object.keys(conversationMessages || {}).forEach(id => {
              const msgs = conversationMessages[id] || [];
              let t = 0;
              for (let i = msgs.length - 1; i >= 0 && i >= msgs.length - 5; i--) { const mt = Number(msgs[i] && msgs[i].time) || 0; if (mt > t) t = mt; }
              if (!t) return;
              lastById[id] = t;
              const oid = convoMeta[id] && convoMeta[id].otherUserId;
              if (oid && (lastByPerson[oid] || 0) < t) lastByPerson[oid] = t;
            });
          } catch (e) {}
          const tsOf = (c) => {
            const oid = (convoMeta[c.id] && convoMeta[c.id].otherUserId) || c.otherUserId;
            let t = Math.max(lastById[c.id] || 0, (oid && lastByPerson[oid]) || 0, Number(c._lastMsgAt) || 0);
            const realKnown = t > 0;
            c._realAt = t;   // the row shows this same time, so the order and the label always agree
            if (!t) {   // nothing loaded yet: a short "how long ago" label on the row ("5m", "3h", "6d", "2w", "Yesterday")
              const r = /^\s*(\d+)\s*(s|m|min|mins|h|hr|hrs|d|w|wk)\s*(ago)?\s*$/i.exec(String(c.time || ''));
              if (r) { const n = parseInt(r[1], 10), u = r[2].toLowerCase(); const ms = u === 's' ? 1e3 : u.charAt(0) === 'm' ? 6e4 : u.charAt(0) === 'h' ? 36e5 : u === 'd' ? 864e5 : 6048e5; t = Date.now() - n * ms; }
              else if (/^\s*yesterday\s*$/i.test(String(c.time || ''))) t = Date.now() - 864e5;
            }
            if (!t) {   // nothing loaded yet: use the clock time shown on the row ("9:13 AM"), today or yesterday
              const m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i.exec(String(c.time || ''));
              if (m) { const d = new Date(); let h = (parseInt(m[1], 10) % 12) + (/pm/i.test(m[3]) ? 12 : 0); d.setHours(h, parseInt(m[2], 10), 0, 0); if (d.getTime() > Date.now()) d.setDate(d.getDate() - 1); t = d.getTime(); }
            }
            // A real message time always wins; a guess from the row label only ever moves forward, so it never drops back
            if (realKnown) { c._actAt = t; return t; }
            // Nothing real known: one guess from the label, kept until the label changes. The time this row was added on this phone
            // (_localAt) is the last resort only, so an old chat that gets rebuilt can never jump to the top
            if (!c._guessAt || c._guessFor !== c.time) { c._guessAt = t || Number(c._localAt) || 0; c._guessFor = c.time; }
            c._actAt = c._guessAt;
            return c._actAt;
          };
          const keyed = arr.map((c, i) => ({ c, i, t: tsOf(c) }));
          keyed.sort((a, b) => ((b.c.pinned ? 1 : 0) - (a.c.pinned ? 1 : 0)) || (b.t - a.t) || (a.i - b.i));
          return keyed.map(k => k.c);
        }

        function inboxContent(){
          purgeTestAccountForeignConvos();
          // The search bar is open: the space under it shows people, new chats and results (tutor-chat.js)
          if (inboxSearchActive) return sxSearchHTML(inboxSearchQuery);
          const applyView = (arr) => {
            if (inboxViewFilter === 'unread') return arr.filter(c => c.unread && !c.read);
            if (inboxViewFilter === 'pinned') return arr.filter(c => c.pinned);
            return arr;
          };
          const shown = (arr) => arr.filter(c => c && !(window.CL && CL.hidden(c)));   // chats you deleted stay out
          const emptyLabel = (defaultText) => inboxViewFilter === 'pinned' ? 'No pinned messages.' : defaultText;
          // Empty inbox / requests / pinned: just a clean blank page, no text
          const emptyState = (title, body, fallback) => `<div class="inbox-empty empty-center"></div>`;
          if (inboxFilter === 'meetings') inboxFilter = 'general';
          loadLastActives();
          if (inboxFilter === 'general') {
            dedupeDirectConvos();
            // General shows everything (direct chats and collaborations) until the Collaborations pill separates them out
            const generalSeen = new Set();
            const generalAll = [...primaryConvos, ...collabConvos].filter(c => c && !generalSeen.has(c.id) && generalSeen.add(c.id));
            const list = sortConvosByRecentActivity(applyView(shown(generalAll).filter(c => !(c.meeting || isMeetingConvo(c.id)))));
            const rowsHTML = sxWithTutorRow(list);
            if (inboxViewFilter === 'pinned' && !rowsHTML) return `<div class="inbox-empty text-center" style="padding:88px 40px 0;font-size:14.5px;line-height:1.55;color:var(--sx-mut,#6b7280)">No pinned chats yet.<br>Hold a chat, then tap Pin.</div>`;
            return rowsHTML || emptyState('Your inbox is empty', 'Tap the menu in the top right corner to start messaging your contacts. Your conversations will show up here.', 'No messages.');
          }
          if (inboxFilter === 'requests') {
            const incoming = applyView(requestConvos);
            const sent = applyView(sentRequestConvos);
            loadRequestHistory();
            // A request still waiting is already at the top with its buttons, so it isn't repeated below
            const waiting = new Set(requestConvos.concat(sentRequestConvos).map(c => c && (c.connectionRequestId || c.id)).filter(Boolean));
            const history = inboxViewFilter === 'all' ? (requestHistory || []).filter(h => !(h.kind === 'sent' && waiting.has(h.req))) : [];
            const top = incoming.map(c => requestRow(c)).join('') + sent.map(c => sentRequestRow(c)).join('');
            if (inboxViewFilter === 'all' && requestHistoryFailed && !requestHistory) {
              return top + `<div class="req-hist-note">Your history could not be loaded.<br><button type="button" onclick="requestHistoryRetry()">Try again</button></div>`;
            }
            if (inboxViewFilter === 'all' && !requestHistory) {
              return top + `<div aria-hidden="true">${'<div class="req-hist-sk"><i></i><span><b></b><b></b></span></div>'.repeat(top ? 3 : 7)}</div>`;
            }
            if (!top && !history.length) {
              return `<div class="req-hist-note">No requests yet.<br>Requests you send and receive will show here.</div>`;
            }
            return top + requestHistoryHTML(history);
          }
          if (inboxFilter === 'collaborations') {
            if (!generalCollabsLoaded && !generalCollabsLoading) loadGeneralCollabs();
            const list = sortConvosByRecentActivity(applyView(shown(collabConvos)));
            const discoverHTML = inboxViewFilter === 'all' ? discoverCollabsSectionHTML() : '';
            if (list.length) return list.map(c => convoRow(c)).join('') + discoverHTML;
            if (discoverHTML && inboxViewFilter === 'all') {
              return `
                <div class="bg-white px-5 pt-6 pb-4 flex flex-col items-center text-center">
                  <button type="button" onclick="openNewCollaboration()" class="ce-btn" aria-label="Create a collaboration">${Icon('plus', 'w-5 h-5')}<span>New collaboration</span></button>
                  <div class="text-sm text-gray-400" style="max-width:280px;line-height:1.5;margin-top:12px;">Start your own, or join one below</div>
                </div>${discoverHTML}`;
            }
            if (inboxViewFilter === 'pinned') {
              return `<div class="inbox-empty bg-white p-8 text-center text-gray-400 text-sm">${emptyLabel('No collaborations yet.')}</div>`;
            }
            return `
              <div class="inbox-empty empty-center w-full px-8 text-center">
                <div class="collab-empty2">
                  <button type="button" class="ce2-faces" onclick="openNewCollaboration()" aria-label="Create a collaboration"><span class="ce2-av"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="9" r="3.6"/><path d="M5.5 20c1.2-3.6 3.6-5.4 6.5-5.4s5.3 1.8 6.5 5.4"/></svg></span><span class="ce2-av"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="9" r="3.6"/><path d="M5.5 20c1.2-3.6 3.6-5.4 6.5-5.4s5.3 1.8 6.5 5.4"/></svg></span><span class="ce2-av"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="9" r="3.6"/><path d="M5.5 20c1.2-3.6 3.6-5.4 6.5-5.4s5.3 1.8 6.5 5.4"/></svg></span><span class="ce2-av ce2-plus">${Icon('plus', 'w-6 h-6')}</span></button>
                  <b>Your teams live here</b>
                  <p>Make a collaboration for a project, a study group or an assignment. Everyone gets one chat and shared files.</p>
                  <button type="button" onclick="openNewCollaboration()" class="ce2-btn" aria-label="Create a collaboration">${Icon('plus', 'w-5 h-5')}<span>New collaboration</span></button>
                </div>
              </div>`;
          }
          return `
            <div class="inbox-empty bg-white p-8 text-center text-gray-400 text-sm">${emptyLabel('No general messages.')}</div>`;
        }

        const convoMeta = {};

        // The open chat should always know who it is with. If its entry was dropped (e.g. a clean-up of
        // people you are not connected to) rebuild it from the inbox row or from the last copy we saw.
        const convoMetaLastSeen = {};
        function activeConvoMetaSafe(id){
          let m = convoMeta[id];
          if (m) { convoMetaLastSeen[id] = Object.assign({}, m); return m; }
          const row = (typeof convoArrays === 'function' ? convoArrays().flat() : []).find(x => x && x.id === id);
          if (row) {
            m = { icon: row.icon, avatarBg: row.avatarBg, name: row.name, username: row.username, photo: row.photo, preview: row.preview, otherUserId: row.otherUserId };
          } else if (convoMetaLastSeen[id]) {
            m = Object.assign({}, convoMetaLastSeen[id]);
          }
          if (m) { convoMeta[id] = m; return m; }
          return { icon: 'user', avatarBg: 'bg-gray-100', name: 'Conversation' };
        }

        function convoDisplayName(c){
          if (!c) return '';
          // Was `@${c.username}`
          return c.username || c.name || '';
        }

        function callDisplayName(c){
          if (!c) return '';
          return c.name || c.username || '';
        }


        // ---- Inbox: "@" badge when I'm tagged, and "You:" / "~ Name:" in front of a group's last message ----
        // Is this group message for one of these names: tagged with @ (or @all), or a reply to something they said?
        function convoTextMentions(text, names){
          const p = meetingChatParse(text), body = p.body || '', list = names.map(n => String(n || '').trim().replace(/^@/, '')).filter(Boolean);
          if (p.rname && list.some(n => n.toLowerCase() === p.rname.toLowerCase())) return 'reply';
          if (body.indexOf('@') === -1) return '';
          const alt = list.concat('all', 'everyone').sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
          return new RegExp('(^|[\\s(])@(' + alt + ')(?![\\w])', 'i').test(body) ? 'tag' : '';
        }
        function convoMyNames(meta){
          const names = (meta && meta.members || []).filter(m => m && m.mine).map(m => m.name);
          if (typeof profileData !== 'undefined' && profileData) names.push(profileData.name, profileData.username);
          return names;
        }
        function convoTextMentionsMe(text, meta){
          try { return !!meta && meta.icon === 'users' && !!convoTextMentions(text, convoMyNames(meta)); } catch (e) { return false; }
        }
        // Messages in the open chat that are for me and not seen yet: the round @ above the arrow goes through them, oldest first
        const convoForMe = {};   // convoId -> [message time]
        function convoForMeCollect(id, count){
          const meta = convoMeta[id]; if (!meta || meta.icon !== 'users' || !count) return;
          const fresh = (conversationMessages[id] || []).filter(m => m && m.from !== 'me' && m.from !== 'system').slice(-count);
          convoForMe[id] = fresh.filter(m => convoTextMentionsMe(m.text, meta)).map(m => m.time);
        }
        function convoForMeSync(){
          const log = document.getElementById('convo-log'), wrap = document.getElementById('convo-log-wrap'); let btn = document.getElementById('convo-forme-btn');
          let list = convoForMe[activeConvoId] || [];
          if (log && list.length) {   // the ones on the screen have been seen
            const r = log.getBoundingClientRect();
            list = convoForMe[activeConvoId] = list.filter(t => { const el = log.querySelector('[data-cv-key="' + String(activeConvoId).replace(/"/g, '') + '|' + Number(t) + '"]'); if (!el) return false; const b = el.getBoundingClientRect(); return b.bottom < r.top + 24 || b.top > r.bottom - 24; });
          }
          if (!list.length || !wrap) { if (btn) btn.remove(); return; }
          if (!btn) { wrap.insertAdjacentHTML('beforeend', '<button type="button" id="convo-forme-btn" class="convo-jump-btn" onclick="convoForMeGo()" title="Go to the message for you" aria-label="Go to the message for you">' + mentionAtSVG(18) + '<b></b></button>'); btn = document.getElementById('convo-forme-btn'); }
          btn.querySelector('b').textContent = list.length > 1 ? list.length : '';
        }
        function convoForMeGo(){ const l = convoForMe[activeConvoId] || [], t = l.shift(); if (t != null) convoJumpToMessage(t); setTimeout(convoForMeSync, 450); }
        function mentionAtSVG(size){ return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></svg>`; }
        function convoRowPreviewPrefix(c){
          try {
            if (!c || c.icon !== 'users') return '';
            const msgs = conversationMessages[c.id] || [];
            const last = msgs[msgs.length - 1];
            if (!last || last.from === 'system') return '';
            if ((last.attachments || []).some(a => a && a.type === 'stitch/tutor')) return 'Festus_ai: ';
            if (last.from === 'me') return 'You: ';
            const meta = convoMeta[c.id] || c;
            const mem = last.fromUser ? (meta.members || []).find(m => m && m.otherUserId === last.fromUser) : null;
            return mem && mem.name ? '~ ' + mem.name + ': ' : '';
          } catch (e) { return ''; }
        }
        function mentionAtBadge(){
          return `<span class="mention-at flex items-center justify-center flex-shrink-0" title="Someone tagged you or replied to you">${mentionAtSVG(20)}</span>`;
        }
        // The blue tick beside a verified person's name: in the chat list, at the top of the chat and on their info page
        function chatVerifiedBadge(c){
          const id = c && c.icon !== 'users' && !c.isMeeting ? c.otherUserId : null;
          return id && typeof verifiedNameBadge === 'function' ? verifiedNameBadge(id) : '';
        }
        function convoRow(c){
          const { id, icon, avatarBg, name, username, preview, photo } = c;
          // Work the label out fresh from when the last message really arrived, so an old "1:33 PM" does not stay up
          // after it has become "9h" (the row order below uses the same moment)
          const lastAt = Number(c._realAt) || Number(c._lastMsgAt) || Number(c._guessAt) || 0;
          const time = lastAt ? formatRequestTime(lastAt) : c.time;
          if (!convoMeta[id]) convoMeta[id] = { icon, avatarBg, name, username, preview, photo };
          const isSel = selectedConvos.has(id);
          const showUnread = c.unread && !c.read;
          const isActiveChat = activeConvoId === id && document.getElementById('app-shell') && document.getElementById('app-shell').classList.contains('messaging-split');
          return `
            <div class="mg-row flex items-center gap-4 px-5 cursor-pointer ${isSel ? 'sel' : ''}${showUnread ? ' unr' : ''}${isActiveChat ? ' convo-active' : ''}"
              style="${isSel ? `background:rgba(65,105,225,0.14);` : ''}"
              onmousedown="startPress('convoLongPressSelect','${escapeForJsAttr(id)}', event)" onmouseup="endPress()" onmouseleave="endPress()"
              ontouchstart="startPress('convoLongPressSelect','${escapeForJsAttr(id)}', event)" ontouchend="endPress()" ontouchmove="movePress(event)" ontouchcancel="endPress()"
              onclick="handleRowTap('convoTap','${escapeForJsAttr(id)}')">
              ${selectMode ? `<div class="w-5 h-5 rounded-full border-2 ${isSel ? `bg-[${ROYAL}] border-[${ROYAL}]` : 'border-gray-300'} flex items-center justify-center flex-shrink-0">${isSel ? IconBold('check','w-3.5 h-3.5 text-white') : ''}</div>` : ''}
              <div class="av-w${avOnCls(c.otherUserId ? c : Object.assign({}, c, convoMeta[id]))}"><div class="mg-av w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden cursor-pointer"${selectMode ? '' : ` onclick="event.stopPropagation(); openPersonProfileForConvo('${escapeForJsAttr(id)}')"`}>${avatarInnerHTML(c,'w-6 h-6')}</div></div>
              <div class="mg-mid flex-1 min-w-0">
                <div class="flex items-center gap-1.5">
                  <div class="font-semibold text-sm ${showUnread ? '' : 'text-gray-700'}">${escapeHtml(name)}</div>${chatVerifiedBadge(c)}
                  ${c.pinned ? '<svg viewBox="0 0 24 24" class="cl-pin" width="14" height="14" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex:none" role="img" aria-label="Pinned"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>' : ''}
                </div>
                <div class="text-xs ${showUnread ? 'text-gray-800 font-medium' : 'text-gray-500'} truncate">${escapeHtml(convoRowPreviewPrefix(c))}${previewWithIconHTML(preview)}</div>
              </div>
              <div class="flex flex-col items-end gap-1 flex-shrink-0">
                <div class="mg-time text-[11px]" style="${showUnread && c.mentioned ? 'color:#1e90ff;font-weight:600;' : ''}">${time}</div>
                ${showUnread ? `<div class="flex items-center gap-1.5">${c.mentioned ? mentionAtBadge() : ''}${unreadCountBadge(c.unreadCount, c.mentioned)}</div>` : ''}
              </div>
            </div>`;
        }

        // A plain dot only ever showed "something's unread", not how much
        function unreadCountBadge(count, mentioned){
          const n = count || 1;
          // Rows where I was tagged use the blue pill and show the full count (up to 99+)
          const label = mentioned ? (n > 99 ? '99+' : String(n)) : (n > 9 ? '9+' : String(n));
          return `<div class="rounded-full bg-blue-500 text-white flex items-center justify-center flex-shrink-0" style="${mentioned ? 'min-width:1.4rem;height:1.4rem;font-size:11px;' : 'min-width:1.25rem;height:1.25rem;font-size:10px;'}padding:0 0.4rem;font-weight:700;line-height:1;">${label}</div>`;
        }

        // ---- Message requests (accept/reject) ----
        function requestRow(c){
          const { id, icon, avatarBg, name, preview, time, photo } = c;
          const avatarInner = avatarMediaHTML(photo, icon, 'w-6 h-6', name);
          return `
            <div class="flex items-center gap-5 px-5 py-4 bg-white">
              <div class="mg-av rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden cursor-pointer" style="width:52px;height:52px;" onclick="openPersonProfileForConvo('${escapeForJsAttr(id)}')">${avatarInner}</div>
              <div class="flex-1 min-w-0 cursor-pointer" onclick="openPersonProfileForConvo('${escapeForJsAttr(id)}')">
                <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(name)}</div>
                <div class="text-xs text-gray-500 mt-0.5 truncate">${escapeHtml(preview || 'Wants to connect with you')}</div>
                <div class="text-[11px] text-gray-400 mt-0.5">${time}</div>
              </div>
              <div class="flex items-center gap-2 flex-shrink-0">
                <button onclick="event.stopPropagation(); rejectRequest('${escapeForJsAttr(id)}')" aria-label="Ignore" class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-white" style="border:1.5px solid #d1d5db;color:#6b7280;">${IconBold('close','w-4 h-4')}</button>
                <button onclick="event.stopPropagation(); acceptRequest('${escapeForJsAttr(id)}')" aria-label="Accept" class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-white" style="border:1.5px solid ${ROYAL};color:${ROYAL};">${IconBold('check','w-4 h-4')}</button>
              </div>
            </div>`;
        }

        // ---- Request history: everything that happened with your requests, newest first ----
        // Read from connection_events (received, sent, accepted, declined, cancelled, removed).
        // The database writes each entry itself; people can only read their own.
        const CONNECTION_EVENTS_TABLE = 'connection_events';
        let requestHistory = null, requestHistoryLoading = false, requestHistoryAt = 0, requestHistoryFailed = false;
        async function loadRequestHistory(force){
          if (requestHistoryLoading) { if (force) requestHistoryAt = 0; return; }
          if (!force && requestHistoryAt && Date.now() - requestHistoryAt < 10000) return;
          const sb = getSupabaseClient(); if (!sb) return;
          requestHistoryLoading = true;
          const before = JSON.stringify(requestHistory) + requestHistoryFailed;
          try {
            const me = await getCachedAuthUser(); if (!me) return;
            const { data, error } = await sb.from(CONNECTION_EVENTS_TABLE)
              .select('id,request_id,from_user,to_user,kind,actor,created_at')
              .or(`from_user.eq.${me.id},to_user.eq.${me.id}`)
              .order('created_at', { ascending: false })
              .order('id', { ascending: false })
              .limit(150);
            if (error) throw error;
            const rows = Array.isArray(data) ? data : [];
            const others = Array.from(new Set(rows.map(r => r.from_user === me.id ? r.to_user : r.from_user).filter(Boolean)));
            const profs = {};
            if (others.length) {
              const { data: pr } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,name,username,photo').in('user_id', others);
              (pr || []).forEach(x => { profs[x.user_id] = x; });
            }
            requestHistory = rows.map(r => {
              const mine = r.from_user === me.id, other = mine ? r.to_user : r.from_user, p = profs[other] || {};
              return { id: r.id, req: r.request_id, mine, other, kind: r.kind, byMe: r.actor === me.id, at: r.created_at, name: p.name || p.username || 'Stittch member', photo: p.photo || null };
            });
            requestHistoryFailed = false;
          } catch (e) { requestHistoryFailed = true; console.warn('Loading request history failed:', e); }
          finally { requestHistoryLoading = false; requestHistoryAt = Date.now(); }
          const changed = before !== JSON.stringify(requestHistory) + requestHistoryFailed;
          if (changed && inboxFilter === 'requests' && typeof currentTab !== 'undefined' && currentTab === 3) rerenderInboxList();
        }
        function requestHistoryRetry(){ requestHistoryFailed = false; requestHistoryAt = 0; rerenderInboxList(); }
        function requestHistoryLine(h){
          if (h.kind === 'sent') return h.mine ? 'You sent a request' : 'Sent you a request';
          if (h.kind === 'accepted') return h.mine ? 'Accepted your request' : 'You accepted their request';
          if (h.kind === 'declined') return h.mine ? 'Your request was not accepted' : 'You declined their request';
          if (h.kind === 'cancelled') return 'You cancelled your request';
          return 'You removed this connection';
        }
        function requestHistoryHTML(list){
          if (!list || !list.length) return '';
          const now = new Date(), dayOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
          const label = (d) => {
            const gap = Math.round((dayOf(now) - dayOf(d)) / 864e5);
            if (gap <= 0) return 'Today';
            if (gap === 1) return 'Yesterday';
            return d.toLocaleDateString('en-GB', Object.assign({ day: 'numeric', month: 'long' }, gap < 7 ? { weekday: 'long' } : {}, d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }));
          };
          let last = '';
          return list.map(h => {
            const d = new Date(h.at); if (isNaN(d)) return '';
            const day = label(d), head = day === last ? '' : `<div class="mr-sec mr-pad req-hist-day">${day}</div>`;
            last = day;
            return `${head}
            <div class="req-hist-row flex items-center gap-4 px-5 py-3 cursor-pointer" onclick="openPersonProfile('${escapeForJsAttr(h.other)}')">
              <div class="mg-av flex-shrink-0 rounded-full flex items-center justify-center overflow-hidden" style="width:48px;height:48px;">${avatarMediaHTML(h.photo, 'user', 'w-6 h-6', h.name)}</div>
              <div class="flex-1 min-w-0">
                <div class="req-hist-name truncate">${escapeHtml(h.name)}</div>
                <div class="req-hist-line truncate">${requestHistoryLine(h)}</div>
              </div>
              <span class="req-hist-time flex-shrink-0">${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
            </div>`;
          }).join('');
        }

        // ---- Requests I've sent (pending, cancellable) ----
        function sentRequestRow(c){
          const { id, icon, avatarBg, name, preview, time, photo } = c;
          const avatarInner = avatarMediaHTML(photo, icon, 'w-6 h-6', name);
          return `
            <div class="flex items-center gap-5 px-5 py-4 bg-white">
              <div class="mg-av flex-shrink-0 rounded-full flex items-center justify-center overflow-hidden cursor-pointer" style="width:52px;height:52px;" onclick="openPersonProfileForConvo('${escapeForJsAttr(id)}')">${avatarInner}</div>
              <div class="flex-1 min-w-0 cursor-pointer" onclick="openPersonProfileForConvo('${escapeForJsAttr(id)}')">
                <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(name)}</div>
                <div class="text-xs text-gray-500 mt-0.5 truncate">${escapeHtml(preview || 'Invitation sent')}</div>
                <div class="text-[11px] text-gray-400 mt-0.5">${time}</div>
              </div>
              <button onclick="event.stopPropagation(); confirmWithdrawSentRequest('${escapeForJsAttr(id)}','${escapeForJsAttr(name)}')" class="text-xs font-semibold px-4 py-1.5 rounded-full flex-shrink-0 bg-white" style="border:1.5px solid #fca5a5;color:#dc2626;">Cancel</button>
            </div>`;
        }

        function confirmWithdrawSentRequest(id, name){
          openAppConfirmModal('Withdraw invitation?', `Your invitation to ${name} will be withdrawn.`, 'Withdraw', () => cancelSentRequest(id));
        }

        function cancelSentRequest(id){
          const idx = sentRequestConvos.findIndex(c => c.id === id);
          if (idx === -1) return;
          const [c] = sentRequestConvos.splice(idx, 1);
          renderInboxTab();
          if (typeof syncConnectNotif === 'function') syncConnectNotif({ requestId: c.connectionRequestId || c.id, otherUserId: c.otherUserId }, 'remove');
          if (typeof clearRequestSentLocally === 'function') clearRequestSentLocally(c.otherUserId);
          if (typeof cancelMyConnectionRequestTo !== 'function') { queueSaveUserState(); return; }
          // FIX: this used to remove the row and save state immediately, with no check on whether
          // the backend cancel actually succeeded
          cancelMyConnectionRequestTo(c.otherUserId).then(ok => {
            if (ok) { queueSaveUserState(); loadRequestHistory(true); return; }
            sentRequestConvos.splice(idx, 0, c);
            const dp = (typeof discoverPeople !== 'undefined') ? discoverPeople.find(p => p.id === c.otherUserId) : null;
            if (dp) dp.requestSent = true;
            if (typeof viewedProfile !== 'undefined' && viewedProfile && viewedProfile.id === c.otherUserId) viewedProfile.requestSent = true;
            renderInboxTab();
          });
        }

        function acceptRequest(id){
          const idx = requestConvos.findIndex(c => c.id === id);
          if (idx === -1) return;
          const [c] = requestConvos.splice(idx, 1);
          if (typeof syncConnectNotif === 'function') syncConnectNotif({ requestId: c.connectionRequestId || c.id }, 'accepted');
          primaryConvos.unshift({ ...c, preview: c.preview || 'You are now connected', unread: true, read: false, unreadCount: 1, network: true, _localAt: Date.now(), _lastMsgAt: Date.now() });
          queueSaveUserState();
          renderInboxTab();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
          if (cachedNetworkCount !== null) cachedNetworkCount += 1;
          paintNetworkLive();
          if (currentTab === 4) renderProfile(); 
          if (typeof removeFromDiscover === 'function') removeFromDiscover(c.otherUserId); 
          setConnectionRequestStatus(c.connectionRequestId, 'accepted').then(() => {
            if (typeof refreshNetworkCount === 'function') refreshNetworkCount();
            loadRequestHistory(true);
          });
        }
        function rejectRequest(id){
          const idx = requestConvos.findIndex(c => c.id === id);
          if (idx === -1) return;
          const [c] = requestConvos.splice(idx, 1);
          if (typeof syncConnectNotif === 'function') syncConnectNotif({ requestId: c.connectionRequestId || c.id }, 'declined');
          queueSaveUserState();
          renderInboxTab();
          setConnectionRequestStatus(c.connectionRequestId, 'rejected').then(() => loadRequestHistory(true));
        }
        async function setConnectionRequestStatus(connectionRequestId, status){
          if (!connectionRequestId) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            await sb.from(CONNECTION_REQUESTS_TABLE).update({ status }).eq('id', connectionRequestId);
          } catch (e) { console.warn('Updating connection request status failed:', e); }
        }

        let connectionRequestsLoaded = false;
        // Requests that arrived while the sender's public profile was not saved yet show up as
        // "Stittch member"
        let healRequestNamesBusy = false;
        let lastHealRequestNamesAt = 0;
        async function healRequestSenderNames(){
          if (healRequestNamesBusy) return;
          // Names are refreshed for every request now, so don't hit the database on every 5s poll.
          if (Date.now() - lastHealRequestNamesAt < 30000) return;
          lastHealRequestNamesAt = Date.now();
          const stale = requestConvos.concat(sentRequestConvos).filter(c => c && c.otherUserId);
          if (!stale.length) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          healRequestNamesBusy = true;
          try {
            const { data: profiles } = await sb.from(PUBLIC_PROFILES_TABLE).select('*').in('user_id', Array.from(new Set(stale.map(c => c.otherUserId))));
            const byId = {};
            (profiles || []).forEach(p => { byId[p.user_id] = p; });
            let changed = false;
            stale.forEach(c => {
              const p = byId[c.otherUserId];
              const name = p && (p.name || p.username);
              if (!name) return;
              if (c.name === name && (!p.photo || c.photo === p.photo)) return;
              c.name = name;
              c.username = p.username || c.username || '';
              if (p.photo) c.photo = p.photo;
              if (convoMeta[c.id]) { convoMeta[c.id].name = c.name; convoMeta[c.id].username = c.username; if (c.photo) convoMeta[c.id].photo = c.photo; }
              if (typeof notifData !== 'undefined' && Array.isArray(notifData)) {
                notifData.forEach(n => { if (n && n.type === 'connect_request' && n.otherUserId === c.otherUserId) n.name = name; });
              }
              changed = true;
            });
            if (changed) { queueSaveUserState(); renderInboxTab(); }
          } catch (e) { console.warn('Refreshing request sender names failed:', e); }
          healRequestNamesBusy = false;
        }

        async function loadIncomingConnectionRequests(){
          try { await loadIncomingConnectionRequestsCore(); } finally {
            healRequestSenderNames();
            // The sender's profile can land a moment after their request does -- try again shortly.
            setTimeout(healRequestSenderNames, 3000);
            setTimeout(healRequestSenderNames, 9000);
          }
        }

        async function loadIncomingConnectionRequestsCore(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const { data: reqRows, error } = await sb
              .from(CONNECTION_REQUESTS_TABLE)
              .select('*')
              .eq('to_user', me.id)
              .eq('status', 'pending');
            if (error) { connectionRequestsLoaded = true; return; }
            const rows = Array.isArray(reqRows) ? reqRows : [];

            const stillPendingIds = new Set(rows.map(r => r.id));
            let removedAny = false;
            const goneNotifIds = [];
            for (let i = requestConvos.length - 1; i >= 0; i--) {
              const c = requestConvos[i];
              if (c.connectionRequestId && !stillPendingIds.has(c.connectionRequestId)) {
                requestConvos.splice(i, 1);
                goneNotifIds.push(c.connectionRequestId || c.id);
                removedAny = true;
              }
            }
            // Orphans: a notification still waiting for an answer whose request is no longer pending
            if (typeof notifData !== 'undefined' && Array.isArray(notifData)) {
              notifData.filter(n => n && n.type === 'connect_request' && !n.connectionStatus && !stillPendingIds.has(n.connectionRequestId || n.id))
                .forEach(n => goneNotifIds.push(n.connectionRequestId || n.id));
            }
            // A request that is no longer pending was either answered (the notification stays, shown as
            // Accepted / Declined) or withdrawn by the sender (the notification goes). Ask the database which.
            if (goneNotifIds.length && typeof syncConnectNotif === 'function') {
              const ids = Array.from(new Set(goneNotifIds));
              let statusById = null;
              try {
                const { data: goneRows, error: goneErr } = await sb.from(CONNECTION_REQUESTS_TABLE).select('id,status').in('id', ids);
                if (!goneErr && Array.isArray(goneRows)) { statusById = {}; goneRows.forEach(r => { statusById[r.id] = r.status; }); }
              } catch (e) {}
              if (statusById) {
                ids.forEach(id => {
                  const st = statusById[id];
                  if (st === 'accepted') syncConnectNotif({ requestId: id }, 'accepted');
                  else if (st === 'rejected') syncConnectNotif({ requestId: id }, 'declined');
                  else if (!st) syncConnectNotif({ requestId: id }, 'remove');
                });
              }
            }
            if (removedAny) { queueSaveUserState(); renderInboxTab(); }

            if (!rows.length) { connectionRequestsLoaded = true; return; }

            const knownIds = new Set(convoArrays().flat().map(c => c.connectionRequestId).filter(Boolean));
            const newRows = rows.filter(r => !knownIds.has(r.id));
            if (!newRows.length) { connectionRequestsLoaded = true; return; }

            // Guard against the same person showing up more than once in the Requests list
            const knownSenderIds = new Set(convoArrays().flat().filter(c => c.connectionRequestId).map(c => c.otherUserId));
            const latestRowBySender = {};
            newRows.forEach(r => {
              const existing = latestRowBySender[r.from_user];
              if (!existing || new Date(r.created_at) > new Date(existing.created_at)) latestRowBySender[r.from_user] = r;
            });
            const duplicateRowIds = [];
            const dedupedNewRows = [];
            newRows.forEach(r => {
              const isDuplicate = knownSenderIds.has(r.from_user) || latestRowBySender[r.from_user].id !== r.id;
              if (isDuplicate) duplicateRowIds.push(r.id);
              else dedupedNewRows.push(r);
            });
            if (duplicateRowIds.length) {
              sb.from(CONNECTION_REQUESTS_TABLE).update({ status: 'rejected' }).in('id', duplicateRowIds).then(() => {}).catch(() => {});
            }
            if (!dedupedNewRows.length) { connectionRequestsLoaded = true; return; }

            const senderIds = dedupedNewRows.map(r => r.from_user);
            const { data: senderProfiles } = await sb
              .from(PUBLIC_PROFILES_TABLE)
              .select('*')
              .in('user_id', senderIds);
            const profileById = {};
            (senderProfiles || []).forEach(p => { profileById[p.user_id] = p; });

            dedupedNewRows.forEach(row => {
              const senderProfile = profileById[row.from_user];
              const name = (senderProfile && (senderProfile.name || senderProfile.username)) || 'Stittch member';
              const convoId = row.id;
              const entry = {
                id: convoId,
                connectionRequestId: row.id,
                otherUserId: row.from_user,
                icon: 'user',
                avatarBg: 'bg-blue-50',
                name,
                username: (senderProfile && senderProfile.username) || '',
                photo: (senderProfile && senderProfile.photo) || null,
                preview: row.message || '',
                time: formatRequestTime(row.accepted_at || row.created_at),
                _lastMsgAt: Date.parse(row.accepted_at || row.created_at) || 0,
                network: false,
              };
              requestConvos.unshift(entry);
              convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: entry.photo, preview: 'Wants to connect with you', otherUserId: row.from_user };
              if (typeof addNotif === 'function') {
                addNotif({
                  id: convoId,
                  type: 'connect_request',
                  source: 'network',
                  icon: 'user',
                  iconBg: 'bg-blue-50',
                  iconClass: 'text-blue-600',
                  name,
                  message: row.message ? `Wants to connect: "${row.message}"` : 'Wants to connect with you',
                  otherUserId: row.from_user,
                  createdAt: Date.parse(row.created_at || '') || (Date.now() - 600000),
                });
              }
            });
            connectionRequestsLoaded = true;
            renderInboxTab();
            // Accounts are always private now, so incoming connection requests always sit here until
            // manually accepted (see acceptRequest)
          } catch (e) { console.warn('Loading incoming connection requests failed:', e); }
        }

        async function loadMyAcceptedIncomingRequests(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const { data: reqRows, error } = await sb
              .from(CONNECTION_REQUESTS_TABLE)
              .select('*')
              .eq('to_user', me.id)
              .eq('status', 'accepted');
            if (error || !Array.isArray(reqRows) || !reqRows.length) return;

            const knownIds = new Set(convoArrays().flat().map(c => c.id));
            const knownUsers = new Set(convoArrays().flat().map(c => c && c.otherUserId).filter(Boolean));
            const newRows = reqRows.filter(r => !knownIds.has(r.id) && !knownUsers.has(r.from_user));
            if (!newRows.length) return;

            const senderIds = newRows.map(r => r.from_user);
            const { data: senderProfiles } = await sb
              .from(PUBLIC_PROFILES_TABLE)
              .select('*')
              .in('user_id', senderIds);
            const profileById = {};
            (senderProfiles || []).forEach(p => { profileById[p.user_id] = p; });

            newRows.forEach(row => {
              const profile = profileById[row.from_user];
              const name = (profile && (profile.name || profile.username)) || 'Stittch member';
              const convoId = row.id;
              const entry = {
                id: convoId,
                connectionRequestId: row.id,
                otherUserId: row.from_user,
                icon: 'user',
                avatarBg: 'bg-blue-50',
                name,
                username: (profile && profile.username) || '',
                photo: (profile && profile.photo) || null,
                preview: 'You are now connected',
                time: formatRequestTime(row.accepted_at || row.created_at),
                _lastMsgAt: Date.parse(row.accepted_at || row.created_at) || 0,
                unread: false,
                read: true,
                network: true,
                _localAt: Date.now(),
              };
              primaryConvos.unshift(entry);
              convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: entry.photo, preview: entry.preview, otherUserId: row.from_user };
              if (typeof removeFromDiscover === 'function') removeFromDiscover(row.from_user);
            });
            queueSaveUserState();
            renderInboxTab();
            if (currentTab === 4) renderProfile();
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'myContacts') {
              const ov = document.getElementById('overlay');
              if (ov) ov.innerHTML = myContactsHTML();
            }
          } catch (e) { console.warn('Loading accepted incoming requests failed:', e); }
        }

        let connectionUpdatesChannel = null;
        let connectionUpdatesSubscribedForUserId = null;
        async function subscribeToConnectionUpdates(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (connectionUpdatesChannel && connectionUpdatesSubscribedForUserId === myId) return;
          if (connectionUpdatesChannel) { try { sb.removeChannel(connectionUpdatesChannel); } catch (e) {  } connectionUpdatesChannel = null; }
          connectionUpdatesSubscribedForUserId = myId;
          const onConnectionChange = () => {
            if (typeof refreshNetworkCount === 'function') refreshNetworkCount();
            Promise.all([
              loadIncomingConnectionRequests(),
              loadMyAcceptedIncomingRequests(),
              loadMyAcceptedOutgoingRequests(),
              loadMyPendingOutgoingRequests(),
            ]).then(() => reconcileNetworkWithServer()).then(() => {
              // Run after those settle so convoArrays/sentRequestConvos are already up to date when we
              // re-derive connected/requestSent for any open network list
              if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates();
              try { refreshConvoConnectBanner(); } catch (e) {}
              paintNetworkLive();
            }).catch(() => {});
          };
          // Supabase can't filter DELETE events by column, so a removed connection never reached the
          // filtered listeners below
          const onConnectionDeleted = (payload) => {
            const oldRow = payload && payload.old;
            if (!oldRow) { onConnectionChange(); return; }
            if (oldRow.id === undefined) { onConnectionChange(); return; }
            const mine = convoArrays().flat().some(c => c.connectionRequestId === oldRow.id || c.id === oldRow.id);
            if (mine) onConnectionChange();
          };
          const __connCh = connectionUpdatesChannel = sb.channel('connections:' + myId)
            .on('postgres_changes', { event: '*', schema: 'public', table: CONNECTION_REQUESTS_TABLE, filter: `to_user=eq.${myId}` }, onConnectionChange)
            .on('postgres_changes', { event: '*', schema: 'public', table: CONNECTION_REQUESTS_TABLE, filter: `from_user=eq.${myId}` }, onConnectionChange)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: CONNECTION_REQUESTS_TABLE }, onConnectionDeleted)
            .subscribe((status) => {
              // Ignore status events from a channel we already replaced/removed on purpose, otherwise
              // removing it fires CLOSED, which resubscribes, which removes the new one... forever
              if (__connCh !== connectionUpdatesChannel) return;
              if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                stitchResubscribeLive('connections');
              }
            });
          // Catch anything that changed while the app was closed / backgrounded / loading.
          reconcileNetworkWithServer().then(() => { if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates(); });
        }
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reconcileNetworkWithServer().then(() => { if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates(); });
          }
        });

        // ---- Connection-request polling fallback ----
        let connectionsPollInterval = null;
        function startConnectionsPolling(){
          if (connectionsPollInterval) return;
          // Realtime (connection_requests is in the publication) delivers changes instantly
          connectionsPollInterval = setInterval(() => { if (!document.hidden) stitchPollConnectionsNow(); }, 15000);
        }
        // Guarded: one run at a time, and a minimum gap between runs (long when Realtime is healthy)
        let __connPollBusy = false, __connPollLast = 0;
        function stitchPollConnectionsNow(force){
          {
            const sb = getSupabaseClient();
            if (!sb) return;
            if (__connPollBusy) return;
            const joined = !!(connectionUpdatesChannel && connectionUpdatesChannel.state === 'joined');
            const gap = force === true ? 5000 : (joined ? 90000 : 15000);
            if (Date.now() - __connPollLast < gap) return;
            __connPollBusy = true; __connPollLast = Date.now();
            Promise.all([
              loadIncomingConnectionRequests(),
              loadMyAcceptedIncomingRequests(),
              loadMyAcceptedOutgoingRequests(),
              loadMyPendingOutgoingRequests(),
            ]).then(() => reconcileNetworkWithServer()).then(() => {
              if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates();
              try { refreshConvoConnectBanner(); } catch (e) {}
              if (typeof refreshNetworkCount === 'function') refreshNetworkCount();
            }).catch(() => {}).finally(() => { __connPollBusy = false; });
          }
        }

        async function loadMyAcceptedOutgoingRequests(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const { data: reqRows, error } = await sb
              .from(CONNECTION_REQUESTS_TABLE)
              .select('*')
              .eq('from_user', me.id)
              .eq('status', 'accepted');
            if (error || !Array.isArray(reqRows) || !reqRows.length) return;

            const knownIds = new Set(convoArrays().flat().map(c => c.id));
            const knownUsers = new Set(convoArrays().flat().map(c => c && c.otherUserId).filter(Boolean));
            const newRows = reqRows.filter(r => !knownIds.has(r.id) && !knownUsers.has(r.to_user));
            if (!newRows.length) return;

            const recipientIds = newRows.map(r => r.to_user);
            const { data: recipientProfiles } = await sb
              .from(PUBLIC_PROFILES_TABLE)
              .select('*')
              .in('user_id', recipientIds);
            const profileById = {};
            (recipientProfiles || []).forEach(p => { profileById[p.user_id] = p; });

            newRows.forEach(row => {
              const profile = profileById[row.to_user];
              const name = (profile && (profile.name || profile.username)) || 'Stittch member';
              const convoId = row.id;
              const entry = {
                id: convoId,
                connectionRequestId: row.id,
                otherUserId: row.to_user,
                icon: 'user',
                avatarBg: 'bg-blue-50',
                name,
                username: (profile && profile.username) || '',
                photo: (profile && profile.photo) || null,
                preview: 'You are now connected',
                time: formatRequestTime(row.accepted_at || row.created_at),
                _lastMsgAt: Date.parse(row.accepted_at || row.created_at) || 0,
                unread: false,
                read: true,
                network: true,
                _localAt: Date.now(),
              };
              primaryConvos.unshift(entry);
              convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: entry.photo, preview: entry.preview, otherUserId: row.to_user };
              if (typeof removeFromDiscover === 'function') removeFromDiscover(row.to_user); 
              // The request is no longer pending
              if (typeof clearRequestSentLocally === 'function') clearRequestSentLocally(row.to_user);
              if (typeof addNotif === 'function') {
                addNotif({
                  id: 'accepted-' + convoId,
                  type: 'connect_accepted',
                  source: 'network',
                  icon: 'user',
                  iconBg: 'bg-blue-50',
                  iconClass: 'text-blue-600',
                  name,
                  message: `${name} accepted your connection request`,
                  otherUserId: row.to_user,
                  createdAt: Date.parse(row.updated_at || row.responded_at || row.created_at || '') || (Date.now() - 600000),
                });
              }
            });
            renderInboxTab();
            if (currentTab === 4) renderProfile(); 
          } catch (e) { console.warn('Loading accepted outgoing requests failed:', e); }
        }

        // Only one load at a time: the poll, the realtime push and the send flow can all trigger
        // this together, and overlapping runs each added the same request to the Sent list
        let pendingOutgoingLoadInFlight = null;
        function loadMyPendingOutgoingRequests(){
          if (pendingOutgoingLoadInFlight) return pendingOutgoingLoadInFlight;
          pendingOutgoingLoadInFlight = loadMyPendingOutgoingRequestsCore().finally(() => { pendingOutgoingLoadInFlight = null; });
          return pendingOutgoingLoadInFlight;
        }

        async function loadMyPendingOutgoingRequestsCore(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const { data: reqRows, error } = await sb
              .from(CONNECTION_REQUESTS_TABLE)
              .select('*')
              .eq('from_user', me.id)
              .eq('status', 'pending');
            if (error) return;
            const rows = Array.isArray(reqRows) ? reqRows : [];

            // Two pending rows to the same person (a double tap) -> keep the newest, retire the rest.
            const newestByRecipient = {};
            rows.forEach(r => {
              const cur = newestByRecipient[r.to_user];
              if (!cur || new Date(r.created_at) > new Date(cur.created_at)) newestByRecipient[r.to_user] = r;
            });
            const dupIds = rows.filter(r => newestByRecipient[r.to_user].id !== r.id).map(r => r.id);
            if (dupIds.length) {
              sb.from(CONNECTION_REQUESTS_TABLE).update({ status: 'rejected' }).in('id', dupIds).then(() => {}).catch(() => {});
              for (let i = rows.length - 1; i >= 0; i--) { if (dupIds.indexOf(rows[i].id) !== -1) rows.splice(i, 1); }
            }
            const stillPendingIds = new Set(rows.map(r => r.id));
            let removedAny = false;
            const removedAuthorIds = [];
            for (let i = sentRequestConvos.length - 1; i >= 0; i--) {
              const c = sentRequestConvos[i];
              if (c.optimistic) continue;
              if (!stillPendingIds.has(c.connectionRequestId)) {
                removedAuthorIds.push(c.otherUserId);
                sentRequestConvos.splice(i, 1);
                removedAny = true;
              }
            }
            if (removedAny) {
              queueSaveUserState();
              renderInboxTab();
              // A request that's no longer pending was either accepted or declined
              removedAuthorIds.forEach(uid => { if (typeof clearRequestSentLocally === 'function') clearRequestSentLocally(uid); });
            }

            // A request the other person rejected (or that is gone) must stop showing "Cancel request" anywhere
            // (feed posts, Discover, profiles), even when this device never had an inbox row for it
            try {
              const pendingTo = new Set(rows.map(r => r.to_user));
              const inFlight = (typeof connectionRequestSendsInFlight !== 'undefined') ? connectionRequestSendsInFlight : new Set();
              const optimisticTo = new Set(sentRequestConvos.filter(c => c.optimistic).map(c => c.otherUserId));
              const stale = new Set();
              if (typeof feedPosts !== 'undefined' && Array.isArray(feedPosts)) feedPosts.forEach(p => { if (p && p.connectRequestSent && p.authorId && !pendingTo.has(p.authorId)) stale.add(p.authorId); });
              if (typeof discoverPeople !== 'undefined' && Array.isArray(discoverPeople)) discoverPeople.forEach(p => { if (p && p.requestSent && p.id && !pendingTo.has(p.id)) stale.add(p.id); });
              stale.forEach(uid => { if (!inFlight.has(uid) && !optimisticTo.has(uid) && typeof clearRequestSentLocally === 'function') clearRequestSentLocally(uid); });
            } catch (e) {}

            if (!rows.length) return;

            const knownIds = new Set(sentRequestConvos.map(c => c.connectionRequestId));
            const newRows = rows.filter(r => !knownIds.has(r.id));
            if (!newRows.length) return;

            const recipientIds = newRows.map(r => r.to_user);
            const { data: recipientProfiles } = await sb
              .from(PUBLIC_PROFILES_TABLE)
              .select('*')
              .in('user_id', recipientIds);
            const profileById = {};
            (recipientProfiles || []).forEach(p => { profileById[p.user_id] = p; });

            newRows.forEach(row => {
              if (sentRequestConvos.some(c => c.connectionRequestId === row.id || c.otherUserId === row.to_user)) return;
              const profile = profileById[row.to_user];
              const name = (profile && (profile.name || profile.username)) || 'Stittch member';
              const convoId = row.id;
              const entry = {
                id: convoId,
                connectionRequestId: row.id,
                otherUserId: row.to_user,
                icon: 'user',
                avatarBg: 'bg-blue-50',
                name,
                username: (profile && profile.username) || '',
                photo: (profile && profile.photo) || null,
                preview: row.message ? `You: "${row.message}"` : '',
                time: formatRequestTime(row.accepted_at || row.created_at),
                _lastMsgAt: Date.parse(row.accepted_at || row.created_at) || 0,
              };
              sentRequestConvos.unshift(entry);
              convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: entry.photo, preview: 'Request sent', otherUserId: row.to_user };
            });
            queueSaveUserState();
            renderInboxTab();
          } catch (e) { console.warn('Loading pending outgoing requests failed:', e); }
        }

        function formatRequestTime(createdAt){
          const then = createdAt ? new Date(createdAt).getTime() : Date.now();
          const diffMs = Date.now() - then;
          const mins = Math.floor(diffMs / 60000);
          if (mins < 60) {
            return new Date(then).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          }
          const hours = Math.floor(mins / 60);
          if (hours < 24) return hours + 'h';
          const days = Math.floor(hours / 24);
          return days + 'd';
        }

        const MESSAGES_TABLE = 'messages';

        // A group-event notice ("X added Y", "X left the group", etc.) is sent through the same
        // messages table as a normal chat message so it reaches every member's device (and reuses
        const SYS_MSG_PREFIX = '\u0000SYS\u0000';

        // Notifies every other current member of a group (excluding whoever is in
        // opts.excludeUserIds) that something changed
        function sendGroupSystemEvent(convoId, text, opts){
          opts = opts || {};
          const meta = convoMeta[convoId];
          if (!meta || meta.icon !== 'users') return;
          logCallEvent(convoId, text);
          const exclude = opts.excludeUserIds || new Set();
          const localId = 'sys_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          (meta.members || []).forEach(m => {
            if (!m.otherUserId || m.mine || exclude.has(m.otherUserId)) return;
            sendMessageRemote(convoId, m.otherUserId, SYS_MSG_PREFIX + text, null, null, [], localId);
          });
        }

        const CHAT_VOICE_BUCKET = 'chat-voice-notes';

        async function uploadConvoVoiceToStorage(blob, convoId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const ext = (blob.type && blob.type.includes('mp4')) ? 'm4a' : 'webm';
            const path = `${convoId}/${Date.now()}.${ext}`;
            const { error } = await sb.storage.from(CHAT_VOICE_BUCKET).upload(path, blob, { contentType: blob.type || 'audio/webm' });
            if (error) { console.warn('Voice note upload failed:', error.message); return null; }
            const { data } = sb.storage.from(CHAT_VOICE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) || null;
          } catch (err) {
            console.warn('Voice note upload failed:', err);
            return null;
          }
        }

        const CHAT_MEDIA_BUCKET = 'chat-media';

        // ---- Private chat media ----
        const CHAT_SIGNED_URL_TTL = 6 * 60 * 60;   // seconds
        const chatSignedUrlCache = {};              // "bucket/path" -> { url, exp }
        const chatSignFailedAt = {};                // "bucket/path" -> ms of last failure (30s backoff)
        const chatSignQueue = new Map();
        let chatSignTimer = null;
        const CHAT_MEDIA_URL_RE = /https?:\/\/[^"'\s<>)]*\/storage\/v1\/object\/(?:public|sign|authenticated)\/(?:chat-media|chat-voice-notes)\/[^"'\s<>)]*/g;

        function parseChatMediaUrl(url){
          const m = String(url || '').match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/(chat-media|chat-voice-notes)\/([^?#]+)/);
          if (!m) return null;
          let path = m[2];
          try { path = decodeURIComponent(path); } catch (e) {}
          return { bucket: m[1], path, key: m[1] + '/' + path };
        }

        function queueChatMediaSigning(p){
          if (chatSignQueue.has(p.key)) return;
          if (chatSignFailedAt[p.key] && Date.now() - chatSignFailedAt[p.key] < 30000) return;
          chatSignQueue.set(p.key, p);
          if (!chatSignTimer) chatSignTimer = setTimeout(flushChatMediaSigning, 30);
        }

        async function flushChatMediaSigning(){
          chatSignTimer = null;
          const items = Array.from(chatSignQueue.values());
          chatSignQueue.clear();
          const sb = getSupabaseClient();
          if (!sb || !items.length) return;
          const byBucket = {};
          items.forEach(p => { (byBucket[p.bucket] = byBucket[p.bucket] || []).push(p.path); });
          let gotAny = false;
          for (const bucket of Object.keys(byBucket)) {
            try {
              const { data, error } = await sb.storage.from(bucket).createSignedUrls(byBucket[bucket], CHAT_SIGNED_URL_TTL);
              if (error || !data) { byBucket[bucket].forEach(path => { chatSignFailedAt[bucket + '/' + path] = Date.now(); }); continue; }
              data.forEach(row => {
                const key = bucket + '/' + row.path;
                if (row.signedUrl) { chatSignedUrlCache[key] = { url: row.signedUrl, exp: Date.now() + CHAT_SIGNED_URL_TTL * 1000 }; gotAny = true; }
                else chatSignFailedAt[key] = Date.now();
              });
            } catch (e) { console.warn('Signing chat media failed:', e); byBucket[bucket].forEach(path => { chatSignFailedAt[bucket + '/' + path] = Date.now(); }); }
          }
          if (gotAny && typeof activeConvoId !== 'undefined' && activeConvoId) {
            const log = document.getElementById('convo-log');
            if (log) { const keep = log.scrollTop; log.innerHTML = convoLogHTML(); log.scrollTop = keep; }
            // the desktop Contact details panel shows media thumbnails too, so it redraws when the signed links arrive
            try { if (document.querySelector('#desktop-right-panel-body .rcp-grid') && typeof renderRightPanelBody === 'function') renderRightPanelBody(); } catch (e) {}
            const cmOv = document.getElementById('overlay');
            if (cmOv && cmOv.querySelector('.cm-tabs')) {
              const sc = cmOv.querySelector('.overflow-y-auto'), keepY = sc ? sc.scrollTop : 0;
              cmOv.innerHTML = convoMediaLinksDocsHTML();
              const sc2 = cmOv.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = keepY;
            }
          }
        }

        // Sync: returns a signed URL if we already have one, otherwise the original URL while a
        // signed one is fetched in the background (the chat log redraws when it arrives)
        function chatMediaSrc(url){
          const p = parseChatMediaUrl(url);
          if (!p) return url;
          const hit = chatSignedUrlCache[p.key];
          if (hit && hit.exp > Date.now() + 60000) return hit.url;
          queueChatMediaSigning(p);
          return url;
        }

        // Async: always resolves to a usable URL (used by download / viewer / open-in-new-tab).
        async function chatMediaResolve(url){
          const p = parseChatMediaUrl(url);
          if (!p) return url;
          const hit = chatSignedUrlCache[p.key];
          if (hit && hit.exp > Date.now() + 60000) return hit.url;
          const sb = getSupabaseClient();
          if (!sb) return url;
          try {
            const { data, error } = await sb.storage.from(p.bucket).createSignedUrl(p.path, CHAT_SIGNED_URL_TTL);
            if (error || !data || !data.signedUrl) return url;
            chatSignedUrlCache[p.key] = { url: data.signedUrl, exp: Date.now() + CHAT_SIGNED_URL_TTL * 1000 };
            return data.signedUrl;
          } catch (e) { return url; }
        }

        function chatMediaRewriteHtml(html){
          return String(html).replace(CHAT_MEDIA_URL_RE, u => chatMediaSrc(u));
        }

        // The last few files sent from here, so Festus can read them without downloading them again
        const chatSentFiles = [];
        function chatKeepSent(url, blob){ chatSentFiles.unshift({ url, blob }); chatSentFiles.length = Math.min(chatSentFiles.length, 3); }
        function chatSentFile(url){ const h = chatSentFiles.find(x => x.url === url); return h ? h.blob : null; }
        window.chatSentFile = chatSentFile;
        async function uploadConvoAttachmentsToStorage(attachments, convoId){
          const sb = getSupabaseClient();
          if (!sb || !attachments || !attachments.length) return [];
          const uploaded = [];
          for (const f of attachments) {
            try {
              const blob = f.file || (f.dataUrl ? await (await fetch(f.dataUrl)).blob() : null);
              if (!blob) continue;
              const dotIdx = f.name ? f.name.lastIndexOf('.') : -1;
              const ext = dotIdx > -1 ? f.name.slice(dotIdx + 1) : ((f.type && f.type.split('/')[1]) || 'dat');
              const path = `${convoId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
              const { error } = await sb.storage.from(CHAT_MEDIA_BUCKET).upload(path, blob, { contentType: f.type || 'application/octet-stream' });
              if (error) { console.warn('Attachment upload failed:', error.message); continue; }
              const { data } = sb.storage.from(CHAT_MEDIA_BUCKET).getPublicUrl(path);
              if (data && data.publicUrl && !/^(image|video|audio)\//.test(f.type || '')) chatKeepSent(data.publicUrl, blob);
              if (data && data.publicUrl) uploaded.push({ url: data.publicUrl, name: f.name, type: f.type, size: blob.size || 0 });
            } catch (err) { console.warn('Attachment upload threw an error:', err); }
          }
          return uploaded;
        }

        function missingColumnFromError(error){
          if (!error) return null;
          const msg = error.message || '';
          const m = msg.match(/find the '([^']+)' column/i);
          return m ? m[1] : null;
        }

        async function sendMessageRemote(convoId, otherUserId, text, voiceUrl, voiceDuration, attachments, localId){
          const sb = getSupabaseClient();
          const myId = await getCurrentUserId();
          if (!sb || !myId) return null;
          // Blocked either way: the message never leaves this device. It still looks sent to the sender.
          try { await loadUserBlocks(); } catch (e) {}
          if (otherUserId && isBlockedWith(otherUserId)) return 'blocked-' + (localId || Date.now());
          try {
            const row = {
              convo_id: convoId,
              sender_id: myId,
              recipient_id: otherUserId,
              text: text || '',
            };
            if (voiceUrl) { row.voice_url = voiceUrl; row.voice_duration = voiceDuration || null; }
            if (attachments && attachments.length) { row.attachments = attachments; }
            if (localId) { row.local_id = localId; }

            let data, error;
            for (let attempt = 0; attempt < 5; attempt++) {
              ({ data, error } = await sb.from(MESSAGES_TABLE).insert(row).select('id').single());
              if (!error) break;
              const badCol = missingColumnFromError(error);
              if (badCol && Object.prototype.hasOwnProperty.call(row, badCol)) {
                console.warn(`messages table is missing column '${badCol}' -- sending without it. Run the migration comment above MESSAGES_TABLE to fix this permanently.`);
                delete row[badCol];
                continue;
              }
              break;
            }
            if (error) { console.warn('Message did not sync to Supabase:', error); return null; }
            const isSysEvent = text && text.startsWith(SYS_MSG_PREFIX);
            const meta = convoMeta[convoId];
            if (!isSysEvent && String(convoId).indexOf('dm-') === 0 && otherUserId) { autoInviteAfterMessage(otherUserId); }
            const said = isSysEvent ? '' : meetingChatParse(text).body;   // the alert shows the answer, not the quoted line
            // In a group, someone who is tagged or replied to is told so in the alert
            const them = !isSysEvent && meta && meta.icon === 'users' ? (meta.members || []).find(m => m && m.otherUserId === otherUserId) : null;
            const forThem = them ? convoTextMentions(text, [them.name, them.username]) : '';
            const myName = (typeof profileData !== 'undefined' && profileData.name) || 'New message';
            const byFestus = (attachments || []).some(x => x && x.type === 'stitch/tutor');   // his answer goes out from the phone of the person who asked, but it is his
            const pushTitle = (byFestus ? 'Festus_ai' + (meta && meta.icon === 'users' && meta.name ? ' in ' + meta.name : '') : forThem ? myName + (forThem === 'reply' ? ' replied to you in ' : ' tagged you in ') + (meta.name || 'a group') : myName).slice(0, 100);
            sendPushTo(otherUserId, isSysEvent ? {
              title: (meta && meta.name) || 'Group update',
              body: text.slice(SYS_MSG_PREFIX.length),
              tag: 'group-event-' + convoId,
              data: { kind: 'group_event', convoId },
            } : {
              title: pushTitle,
              body: said ? (said.length > 120 ? said.slice(0, 117) + '...' : said)
                : (attachments && attachments.length && (attachments[0].type === 'stitch/post' || attachments[0].type === 'stitch/challenge' || attachments[0].type === 'stitch/livefile' || attachments[0].type === 'stitch/work')) ? (typeof convoAttachmentPreviewText === 'function' ? convoAttachmentPreviewText(attachments) : 'Shared a post')
                : (attachments && attachments.length ? 'Sent a photo' : 'Sent a voice message'),
              tag: forThem ? 'mention-' + (localId || Date.now()) : 'msg-' + convoId,   // an alert that is for them is not replaced by the next message
              data: { kind: 'message', convoId },
            });
            return (data && data.id) || null;
          } catch (e) { console.warn('Sending message threw an error:', e); return null; }
        }

        // Re-sends a message that never reached the server (shown as "Not delivered").
        const retryingLocalIds = new Set();
        // Files of a message that never got uploaded (a file already sent has its address)
        const convoUnsentFiles = m => (m.attachments || []).filter(a => a && !a.url && !/^stitch\//.test(a.type || ''));
        // A file that never reached the server, whatever the message around it says
        function convoFileLost(m){ return convoUnsentFiles(m).some(a => a.failed || !(a.file instanceof Blob)); }
        const convoHasFile = a => (typeof Blob !== 'undefined' && a.file instanceof Blob) || /^data:/.test(a.dataUrl || '');
        async function retryUnsentMessage(convoId, localId, auto){
          if (!convoId || !localId || retryingLocalIds.has(localId)) return;
          const m = (conversationMessages[convoId] || []).find(x => x && x.localId === localId);
          if (!m || m.id != null) return;
          const meta = convoMeta[convoId];
          if (!meta) return;
          // groups: send to everyone else in it; a group with nobody else has nothing to deliver
          const targets = meta.otherUserId ? [meta.otherUserId] : (meta.icon === 'users' && Array.isArray(meta.members) ? meta.members.filter(x => !x.mine && x.otherUserId).map(x => x.otherUserId) : []);
          if (!targets.length) { delete m.unsent; try { refreshConvoLogIfOpen(convoId); } catch (e) {} return; }
          const waiting = convoUnsentFiles(m);
          if (waiting.length) {
            if (!waiting.every(convoHasFile)) { if (!auto) pushInAppNotification('Send the file again', 'It is no longer kept here. Attach it once more and send it.'); return; }
            if (auto && waiting.some(a => window.stitchBucketCheck && stitchBucketCheck('chat-media', a.size || (a.file && a.file.size) || 0, null))) return;   // too big: trying by itself will not help
          }
          retryingLocalIds.add(localId);
          try {
            if (waiting.length) {
              waiting.forEach(a => { delete a.failed; }); delete m.unsent; refreshConvoLogIfOpen(convoId);
              const up = await uploadConvoAttachmentsToStorage(waiting, convoId);
              if (up.length < waiting.length) { waiting.forEach(a => { a.failed = true; }); m.unsent = true; return; }
              m.attachments = (m.attachments || []).filter(a => waiting.indexOf(a) < 0).concat(up);
            }
            const ids = await Promise.all(targets.map(uid => sendMessageRemote(convoId, uid, m.text || '', m.voice ? m.voice.src : null, m.voice ? m.voice.duration : null, m.attachments || [], localId)));
            const id = ids.filter(Boolean)[0];
            if (id) { m.id = id; delete m.unsent; } else { m.unsent = true; }
          } finally {
            retryingLocalIds.delete(localId);
            refreshConvoLogIfOpen(convoId);
            queueSaveUserState();
          }
        }

        // ---- Every live file made in a chat has its card in the chat ----
        // The person who makes a file posts its card. If that message never arrived (bad network) or was taken out while the file is
        // still there, the card is drawn from the file itself, at the time it was made. It is not a message: nothing is sent.
        const convoHistoryReady = {};
        const convoFileIn = (m, id) => !!m && ((m.attachments || []).some(a => a && a.type === 'stitch/livefile' && a.fileId === id));
        async function convoFileCards(convoId, rows){
          try {
            if (!convoHistoryReady[convoId] || !convoMeta[convoId] || convoMeta[convoId].self || !window.LW || !LW.listFiles) return;
            const all = rows || await LW.listFiles(convoId), myId = await getCurrentUserId();
            if (!all || !all.length || !myId) return;
            const files = all.filter(f => f && f.id && f.convo_id === convoId && !f.restrict_to), msgs = conversationMessages[convoId] || (conversationMessages[convoId] = []);
            const sent = f => msgs.some(m => m && !m.ghost && (convoFileIn(m, f.id) || m.localId === 'lf_' + f.id));   // 'lf_': its card, or the line left where its card was deleted
            const off = f => deletedForMeMessageIds.has('lg_' + f.id) || deletedForMeMessageIds.has('lf_' + f.id) || isBlockedWith(f.created_by);
            const want = files.filter(f => !sent(f) && !off(f));
            const keep = {}; want.forEach(f => { keep['lg_' + f.id] = 1; });
            let changed = false;
            for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i] && msgs[i].ghost && !keep[msgs[i].localId]) { msgs.splice(i, 1); changed = true; }
            want.forEach(f => {
              const at = Date.parse(f.created_at) || 0, age = Date.now() - at;
              if (!at || msgs.some(m => m && m.localId === 'lg_' + f.id)) return;
              if (age < 15000) { setTimeout(() => convoFileCards(convoId), 16000 - Math.max(0, age)); return; }   // the real card is probably on its way
              const mine = String(f.created_by) === String(myId);
              msgs.push({ from: mine ? 'me' : 'them', fromUser: mine ? undefined : f.created_by, text: '', attachments: [{ type: 'stitch/livefile', name: String(f.title || '').slice(0, 120), fileId: f.id, kind: f.kind }], time: at, read: true, localId: 'lg_' + f.id, ghost: true });
              changed = true;
            });
            if (!changed) return;
            msgs.sort((a, b) => (a.time || 0) - (b.time || 0));
            const log = activeConvoId === convoId && document.getElementById('convo-log'), low = log && log.scrollHeight - log.scrollTop - log.clientHeight < 60;
            convoRerenderKeepScroll(convoId);
            if (low) log.scrollTop = log.scrollHeight;
            queueSaveUserState();
          } catch (e) { console.warn('file cards', e); }
        }

        async function loadConversationHistory(convoId){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const myId = await getCurrentUserId();
            // A group message is stored as one row per recipient (so each person's own delivery/read
            // state is independent)
            const cols = 'id,sender_id,text,voice_url,voice_duration,attachments,read,local_id,created_at,edited_at';
            let data, error;
            ({ data, error } = await sb.from(MESSAGES_TABLE)
              .select(cols)
              .eq('convo_id', convoId)
              .or(`sender_id.eq.${myId},recipient_id.eq.${myId}`)
              .order('created_at', { ascending: true }));
            if (error && missingColumnFromError(error)) {
              console.warn('messages table is missing a selected column -- loading with select(*) instead. Run the migration comment above MESSAGES_TABLE to fix this permanently.');
              ({ data, error } = await sb.from(MESSAGES_TABLE)
                .select('*')
                .eq('convo_id', convoId)
                .or(`sender_id.eq.${myId},recipient_id.eq.${myId}`)
                .order('created_at', { ascending: true }));
            }
            if (error || !data) return;
            // Test/reviewer account: only its own messages, never anything a real user sent it
            if (isStitchTestAccount()) data = data.filter(r => String(r.sender_id) === String(myId));
            try { await loadUserBlocks(); } catch (e) {}
            data = data.filter(r => !(r.sender_id && String(r.sender_id) !== String(myId) && isBlockedWith(r.sender_id)));
            const seenLocalIds = new Set();
            const prevLocalMsgs = conversationMessages[convoId] || [];
            const serverLocalIds = new Set(data.map(r => r.local_id).filter(Boolean));
            const fresh = data
              .filter(r => !deletedForMeMessageIds.has(r.id) && !(r.local_id && deletedForMeMessageIds.has(r.local_id)))
              .map(r => {
                const raw = r.text || '';
                const isSys = raw.startsWith(SYS_MSG_PREFIX);
                return {
                  id: r.id,
                  localId: r.local_id || null,
                  from: isSys ? 'system' : (r.sender_id === myId ? 'me' : 'them'),
                  fromUser: (!isSys && r.sender_id && r.sender_id !== myId) ? r.sender_id : undefined,
                  text: isSys ? raw.slice(SYS_MSG_PREFIX.length) : raw,
                  voice: r.voice_url ? sanitizeChatVoice({ src: r.voice_url, duration: r.voice_duration || 0 }) : undefined,
                  attachments: Array.isArray(r.attachments) ? sanitizeChatAttachments(r.attachments) : undefined,
                  read: !!r.read,
                  edited: r.edited_at ? new Date(r.edited_at).getTime() : undefined,
                  time: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
                  _mine: isSys || r.sender_id === myId,
                };
              })
              // My own message/attachment/system-event sent to a group is stored as one row per other
              // member
              .filter((m, idx, arr) => {
                if (!m._mine) return true;
                if (m.localId) {
                  if (seenLocalIds.has(m.localId)) return false;
                  seenLocalIds.add(m.localId);
                  return true;
                }
                return !arr.slice(0, idx).some(prev => prev._mine && !prev.localId && prev.text === m.text && Math.abs(prev.time - m.time) < 5000);
              })
              .map(({ _mine, ...rest }) => rest);
            // Starred is kept on this device only, so carry it over onto the freshly loaded messages
            fresh.forEach(m => {
              if (prevLocalMsgs.some(x => x && x.starred && ((m.id != null && x.id === m.id) || (m.localId && x.localId === m.localId)))) m.starred = true;
            });
            // My own messages that never reached the server used to be wiped, so the chat opened empty.
            // Keep them and mark them "Not delivered" after a while.
            // A group with nobody else in it has no one to deliver to, so nothing there is "not delivered"
            const soloGroup = (() => { const gm = convoMeta[convoId]; return !!(gm && gm.icon === 'users' && Array.isArray(gm.members) && !gm.members.some(x => !x.mine && x.otherUserId)); })();
            if (soloGroup) prevLocalMsgs.forEach(m => { if (m && m.unsent) delete m.unsent; });
            // In a group with only me, my messages live on this device only: keep them all, never mark them "not delivered"
            const stuck = prevLocalMsgs.filter(m => m && !m.ghost && m.from === 'me' && m.localId && m.id == null && !serverLocalIds.has(m.localId));
            if (!soloGroup) {
              stuck.forEach(m => { if (!m.unsent && Date.now() - (m.time || 0) > 60000) m.unsent = true; });
              // Try once more in the background -- the server rules may have changed since it failed
              stuck.forEach(m => { if (m.unsent) retryUnsentMessage(convoId, m.localId, true); });
            }
            // Call entries ("Voice call - Cancelled", "Missed call") live only on this device, so reloading the
            // history from the server must not wipe them
            const callEvents = prevLocalMsgs.filter(m => m && m.from === 'system' && m.id == null && m.text);
            const fileCards = prevLocalMsgs.filter(m => m && m.ghost && !deletedForMeMessageIds.has(m.localId) && !fresh.concat(stuck).some(x => convoFileIn(x, m.attachments[0].fileId)));
            conversationMessages[convoId] = fresh.concat(stuck, callEvents, fileCards).sort((a, b) => (a.time || 0) - (b.time || 0));
            convoHistoryReady[convoId] = true; setTimeout(() => convoFileCards(convoId), 0);
            // The chat now holds the server's full history: make sure this conversation's inbox row
            // shows the real last message instead of an older stored preview
            const loadedConvo = (typeof findConvoAndArray === 'function') ? findConvoAndArray(convoId) : null;
            if (loadedConvo && syncConvoPreviewFromMessages(loadedConvo.arr[loadedConvo.idx])) {
              const [moved] = loadedConvo.arr.splice(loadedConvo.idx, 1);
              if (!moved.pinned) loadedConvo.arr.unshift(moved); else loadedConvo.arr.splice(loadedConvo.idx, 0, moved);
              queueSaveUserState();
              if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab();
            }
          } catch (e) {  }
        }

        // ---- Local "read up to" watermark ----
        function readWmKey(uid){ return 'stitch_read_wm_' + uid; }
        function getReadWm(uid){
          try { return JSON.parse(localStorage.getItem(readWmKey(uid)) || '{}') || {}; } catch (e) { return {}; }
        }
        function bumpReadWm(uid, convoId, msgId){
          const n = Number(msgId);
          if (!uid || !convoId || !isFinite(n)) return;
          const wm = getReadWm(uid);
          if (wm[convoId] >= n) return;
          wm[convoId] = n;
          try { localStorage.setItem(readWmKey(uid), JSON.stringify(wm)); } catch (e) {}
        }
        async function markConvoSeenLocally(convoId){
          try {
            const myId = await getCurrentUserId();
            if (!myId) return;
            const msgs = conversationMessages[convoId] || [];
            let max = null;
            msgs.forEach(m => {
              if (!m || m.mine || m.id == null) return;
              const n = Number(m.id);
              if (isFinite(n) && (max === null || n > max)) max = n;
            });
            if (max !== null) bumpReadWm(myId, convoId, max);
          } catch (e) {}
        }

        async function markConvoMessagesRead(convoId, otherUserId){
          // recipient_id + convo_id is enough (works for DMs and groups), so a chat whose meta lost
          // its otherUserId still gets marked read
          return markGroupConvoMessagesRead(convoId);
        }

        // Marks every message sent to me in this conversation as read on the server.
        async function markGroupConvoMessagesRead(convoId){
          if (convoId === 'stittch-tutor') return;
          const sb = getSupabaseClient();
          const myId = await getCurrentUserId();
          if (!sb || !myId) return;
          await markConvoSeenLocally(convoId);
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const { error } = await sb.from(MESSAGES_TABLE).update({ read: true })
                .eq('convo_id', convoId)
                .eq('recipient_id', myId)
                .eq('read', false)
                .is('voice_url', null);
              if (!error) return;
            } catch (e) {  }
            await new Promise(r => setTimeout(r, 600));
          }
        }

        async function markVoiceMessageAsPlayed(convoId, messageId){
          if (!messageId) return;
          const msgs = conversationMessages[convoId];
          const m = msgs && msgs.find(x => String(x.id) === String(messageId));
          if (!m || m.read) return;
          m.read = true;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            await sb.from(MESSAGES_TABLE).update({ read: true }).eq('id', messageId).eq('read', false);
          } catch (e) { console.warn('Marking voice note as played failed:', e); }
        }

        async function reconcileUnreadMessages(){
          if (isStitchTestAccount()) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          try {
            // Previously this only asked "is there ANY message ever sent to me in this convo that's
            // still read:false on the server?"
            const { data, error } = await sb.from(MESSAGES_TABLE)
              .select('id,convo_id,sender_id,recipient_id,read')
              .or(`sender_id.eq.${myId},recipient_id.eq.${myId}`)
              .order('id', { ascending: false })
              .limit(1000);
            if (error) return;
            const wm = getReadWm(myId);
            const healConvos = new Set();
            const unreadConvoIds = new Set();
            const unreadCounts = {};   // convo_id -> exact number of unread messages received
            const decided = new Set();
            const counting = new Set();
            (data || []).forEach(row => {
              const fromThem = row.recipient_id === myId && row.sender_id !== myId;
              const seenLocally = wm[row.convo_id] != null && Number(row.id) <= wm[row.convo_id];
              if (fromThem && !row.read && seenLocally) { healConvos.add(row.convo_id); row = { ...row, read: true }; }
              if (!decided.has(row.convo_id)) {
                decided.add(row.convo_id);
                if (fromThem && !row.read) {
                  unreadConvoIds.add(row.convo_id);
                  counting.add(row.convo_id);
                  unreadCounts[row.convo_id] = 1;
                }
                // else: I sent the most recent message (or it's read) -- nothing unread.
              } else if (counting.has(row.convo_id)) {
                // Newest-first: keep counting the unbroken run of unread messages from them, stop at the
                // first message that's mine or already read
                if (fromThem && !row.read) unreadCounts[row.convo_id]++;
                else counting.delete(row.convo_id);
              }
            });
            let changed = false;
            convoArrays().flat().forEach(c => {
              // Missed/declined call entries exist only on this device, so the server knows nothing about
              // them. Without this they were wiped from the count the moment Messaging was opened.
              if (!c.unread) c.callUnread = 0;
              const localCalls = (c.unread && !c.read && c.callUnread > 0 && !convoIsInView(c.id)) ? c.callUnread : 0;
              const serverUnread = unreadConvoIds.has(c.id) && !convoIsInView(c.id);
              const shouldBeUnread = serverUnread || localCalls > 0;
              if (shouldBeUnread) {
                const exact = (serverUnread ? (unreadCounts[c.id] || 1) : 0) + localCalls;
                if (!c.unread || c.read || c.unreadCount !== exact) {
                  c.unread = true;
                  c.read = false;
                  c.unreadCount = exact;
                  changed = true;
                }
              } else if (!shouldBeUnread && c.unread) {
                // The locally-restored snapshot can lag behind the server
                c.unread = false;
                c.read = true;
                c.unreadCount = 0;
                c.mentioned = false;
                changed = true;
              }
            });
            healConvos.forEach(id => { markGroupConvoMessagesRead(id); });
            if (typeof markNotifsReadForConvo === 'function') {
              convoArrays().flat().forEach(c => { if (!(c.unread && !c.read)) markNotifsReadForConvo(c.id); });
            }
            if (changed) {
              queueSaveUserState();
              if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab();
              if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
            }
          } catch (e) { console.warn('Reconciling unread messages failed:', e); }
        }

        // Re-syncs the inbox order against what actually happened on the server while this device
        // was signed out
        function convoAttachmentPreviewText(attachments, mine, text){
          const first = attachments && attachments[0];
          if (first && first.type === 'stitch/glimpse') {
            // A reply to a glimpse: the typed reply is the preview, like any other message
            if (text) return text;
            return mine ? 'You replied to a glimpse' : 'Replied to your glimpse';
          }
          if (first && first.type === 'stitch/post') {
            if (first.tagged) {
              // Sender sees who they tagged; the person tagged sees who tagged them.
              if (mine) return first.taggedName ? `You tagged ${first.taggedName}` : 'You tagged them in a post';
              return first.authorName ? `${first.authorName} tagged you` : 'Tagged you in a post';
            }
            if (first.oppId != null) return `Shared an opportunity: "${String(first.title || '').slice(0, 60)}"`;
            return first.caption ? `Shared a post: "${first.caption.slice(0,60)}"` : 'Shared a post';
          }
          // An answer from Festus: its first words, not a file
          if (first && first.type === 'stitch/tutor') return String(text || '').replace(/[*_#`>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Answered';
          if (first && first.type === 'stitch/livefile') return (window.LW && LW.previewText) ? LW.previewText(first) : 'Shared a document';
          if (first && first.type === 'stitch/work') return (window.CW && CW.previewText) ? CW.previewText(first) : 'New work: ' + (first.name || '');
          if (first && first.type === 'stitch/challenge') return mine ? 'You sent a challenge invite' : (first.fromName ? `${first.fromName} challenged you` : 'Challenge invite');
          if (first && first.type && first.type.startsWith('image/')) return '📷 Photo';
          if (first && first.type && first.type.startsWith('video/')) return '🎥 Video';
          return first && first.name ? `📎 ${first.name}` : '📎 Attachment';
        }

        // The inbox row keeps its own copy of the last-message preview/time (c.preview / c.time)
        // A message its sender deleted for everyone stays in its place as a short grey line, on both sides.
        // The first character is an invisible mark, so nobody's real message is ever mistaken for one.
        const MSG_GONE_TEXT = '\u2064This message was deleted';
        function isMsgGone(m){ return !!m && m.from !== 'system' && typeof m.text === 'string' && m.text.charAt(0) === '\u2064'; }
        function msgGoneLabel(mine){ return mine ? 'You deleted this message' : 'This message was deleted'; }
        function msgMakeGone(m){
          m.text = MSG_GONE_TEXT; m.attachments = [];
          delete m.voice; delete m.unsent; delete m.starred;
        }
        function msgGoneHTML(mine){
          return `<span class="cv-gone"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg><span>${msgGoneLabel(mine)}</span></span>`;
        }
        // The chat list shows the real last message again after one is deleted
        function convoPreviewAfterDelete(convoId, time){
          try {
            const found = (typeof findConvoAndArray === 'function') ? findConvoAndArray(convoId) : null;
            const c = found && found.arr[found.idx];
            const msgs = (conversationMessages[convoId] || []).filter(m => m && (m.text || m.voice || (m.attachments || []).length));
            const last = msgs[msgs.length - 1];
            if (!c || (last && last.time > time)) return;
            c.preview = last ? convoMessagePreviewText(last) : '';
            if (last) c.time = formatRequestTime(last.time);
            if (convoMeta[convoId]) convoMeta[convoId].preview = c.preview;
            if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab();
          } catch (e) {}
        }
        function convoMessagePreviewText(m){
          if (!m) return '';
          if (isMsgGone(m)) return msgGoneLabel(m.from === 'me');
          if (m.from === 'system') return m.text || '';
          if (m.voice) return '🎤 Voice message';
          if (Array.isArray(m.attachments) && m.attachments.length) return convoAttachmentPreviewText(m.attachments, m.from === 'me', m.text);
          return meetingChatParse(m.text).body || 'Attachment';
        }
        function syncConvoPreviewFromMessages(c){
          try {
            if (!c || !c.id) return false;
            const msgs = conversationMessages[c.id];
            if (!Array.isArray(msgs) || !msgs.length) return false;
            let last = null;
            for (let i = msgs.length - 1; i >= 0; i--) {
              const m = msgs[i];
              if (m && (m.text || m.voice || (Array.isArray(m.attachments) && m.attachments.length))) { last = m; break; }
            }
            if (!last || !last.time) return false;
            // Only when the message is clearly newer than what the row already reflects (a couple of
            // seconds of slack so a just-sent message doesn't fight its own local preview)
            if (last.time <= (c._lastMsgAt || 0) + 2000) return false;
            const text = convoMessagePreviewText(last);
            if (!text) return false;
            c.preview = text;
            c.time = formatRequestTime(last.time);
            c._lastMsgAt = last.time;
            if (convoMeta[c.id]) convoMeta[c.id].preview = text;
            return true;
          } catch (e) { return false; }
        }
        function syncAllConvoPreviewsFromMessages(){
          let changed = false;
          convoArrays().forEach(arr => {
            const stale = [];
            arr.forEach(c => { if (syncConvoPreviewFromMessages(c)) stale.push(c); });
            // A conversation with newer activity than its row shows belongs at the top, like every
            // other path that receives or sends a message does
            stale.forEach(c => {
              const idx = arr.indexOf(c);
              if (idx > 0 && !c.pinned) { arr.splice(idx, 1); arr.unshift(c); }
            });
            if (stale.length) changed = true;
          });
          if (changed && typeof queueSaveUserState === 'function') queueSaveUserState();
          return changed;
        }

        // ---- Warm chat pictures/files right after sign-in ----
        // Fetches every chat avatar plus the pictures (and small files) from recent messages in the
        // background, so the service worker already has them cached when a chat is opened.
        let chatMediaWarmRunning = false;
        const chatWarmedUrls = new Set();
        async function preloadChatMedia(){
          if (chatMediaWarmRunning) return;
          try {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
            if (navigator.connection && navigator.connection.saveData) return;
          } catch (e) {}
          chatMediaWarmRunning = true;
          try {
            const imgs = [], files = [];
            const addImg = (u) => { if (u && typeof u === 'string' && u.indexOf('data:') !== 0 && u.indexOf('blob:') !== 0 && !chatWarmedUrls.has(u) && imgs.indexOf(u) < 0) imgs.push(u); };
            // 1) Profile pictures: me, every chat, and every group member
            try { if (typeof profileData !== 'undefined') addImg(profileData.photo); } catch (e) {}
            try { convoArrays().flat().forEach(c => addImg(c.photo)); } catch (e) {}
            try {
              Object.keys(convoMeta || {}).forEach(k => {
                const m = convoMeta[k]; if (!m) return;
                addImg(m.photo);
                (m.members || []).forEach(x => addImg(x && x.photo));
              });
            } catch (e) {}
            // 2) Pictures and small files from the most recent messages
            const sb = getSupabaseClient();
            const myId = sb ? await getCurrentUserId() : null;
            if (sb && myId) {
              const { data, error } = await sb.from(MESSAGES_TABLE)
                .select('attachments,created_at')
                .or(`sender_id.eq.${myId},recipient_id.eq.${myId}`)
                .not('attachments', 'is', null)
                .order('created_at', { ascending: false })
                .limit(300);
              if (!error && Array.isArray(data)) {
                data.forEach(row => {
                  (Array.isArray(row.attachments) ? row.attachments : []).forEach(a => {
                    if (!a || !a.url || typeof a.url !== 'string' || a.url.indexOf('http') !== 0) return;
                    const t = String(a.type || '');
                    if (t.indexOf('image/') === 0) addImg(a.url);
                    else if (t.indexOf('video/') !== 0 && t.indexOf('audio/') !== 0 && t.indexOf('stitch/') !== 0
                             && files.length < 40 && !chatWarmedUrls.has(a.url) && files.indexOf(a.url) < 0) files.push(a.url);
                  });
                });
              }
            }
            // 2b) chat-media is a private bucket: sign every link in one batch first. The signed links
            // are kept in chatSignedUrlCache, so chats draw them straight away (no error-then-swap flash).
            const resolved = new Map();
            try {
              const todo = imgs.concat(files).filter(u => typeof parseChatMediaUrl === 'function' && parseChatMediaUrl(u));
              todo.forEach(u => { const pm = parseChatMediaUrl(u); if (pm && !(chatSignedUrlCache[pm.key] && chatSignedUrlCache[pm.key].exp > Date.now() + 60000)) chatSignQueue.set(pm.key, pm); });
              if (chatSignQueue.size) { if (chatSignTimer) { clearTimeout(chatSignTimer); chatSignTimer = null; } await flushChatMediaSigning(); }
              todo.forEach(u => { const pm = parseChatMediaUrl(u); const hit = pm && chatSignedUrlCache[pm.key]; if (hit && hit.url) resolved.set(u, hit.url); });
            } catch (e) {}
            const real = (u) => resolved.get(u) || u;
            const isPrivate = (u) => typeof parseChatMediaUrl === 'function' && !!parseChatMediaUrl(u);
            // 3) Download them a few at a time (pictures first). A private link that could not be signed is skipped.
            const jobs = imgs.filter(u => !isPrivate(u) || resolved.has(u)).map(u => ({ u: real(u), file: false }))
              .concat(files.filter(u => !isPrivate(u) || resolved.has(u)).map(u => ({ u: real(u), file: true })));
            let next = 0;
            const worker = async () => {
              while (next < jobs.length) {
                const j = jobs[next++];
                chatWarmedUrls.add(j.u);
                try {
                  if (j.file) {
                    // Files: check the size first and skip anything over 3 MB to spare mobile data
                    let big = false;
                    try { const h = await fetch(j.u, { method: 'HEAD' }); const len = Number(h && h.headers && h.headers.get('content-length')); if (!h.ok || (len && len > 3 * 1024 * 1024)) big = true; } catch (e) { big = true; }
                    if (!big) { const r = await fetch(j.u); if (r && r.ok) await r.blob(); }
                  }
                  else if (typeof preloadOneFeedMedia === 'function') await preloadOneFeedMedia(j.u, false);
                  else await new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = j.u; });
                } catch (e) {}
              }
            };
            await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
          } catch (e) {
            console.warn('preloadChatMedia failed', e);
          } finally {
            chatMediaWarmRunning = false;
          }
        }
        window.preloadChatMedia = preloadChatMedia;

        async function reconcileConvoOrder(){
          if (isStitchTestAccount()) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          try {
            let { data, error } = await sb.from(MESSAGES_TABLE)
              .select('convo_id,text,voice_url,attachments,created_at,sender_id,read')
              .or(`sender_id.eq.${myId},recipient_id.eq.${myId}`)
              .order('created_at', { ascending: false })
              .limit(500);
            if (error || !data || !data.length) return;
            try { await loadUserBlocks(); } catch (e) {}
            data = data.filter(r => !(r.sender_id && String(r.sender_id) !== String(myId) && isBlockedWith(r.sender_id)));
            if (!data.length) return;
            const latestByConvo = new Map();
            data.forEach(row => {
              if (!latestByConvo.has(row.convo_id)) latestByConvo.set(row.convo_id, row);
            });
            let changed = false;
            latestByConvo.forEach((row, convoId) => {
              let found = findConvoAndArray(convoId);
              if (!found) {
                // A message that came in while the app was closed has no chat yet, so it never showed.
                // Start the chat from that message so it shows in the inbox.
                const fromThem = row.sender_id && String(row.sender_id) !== String(myId);
                if (!(fromThem && row.read === false && String(convoId).indexOf('dm-') === 0 && !(row.text || '').startsWith(SYS_MSG_PREFIX))) return;
                const unreadCount = data.filter(r => r.convo_id === convoId && r.sender_id && String(r.sender_id) !== String(myId) && r.read === false).length;
                const prev = Array.isArray(row.attachments) && row.attachments.length
                  ? convoAttachmentPreviewText(row.attachments, false, row.text)
                  : (row.voice_url ? '🎤 Voice message' : (meetingChatParse(row.text).body || 'Attachment'));
                const rt = row.created_at ? new Date(row.created_at).getTime() : Date.now();
                const entry = { id: convoId, otherUserId: row.sender_id, icon: 'user', avatarBg: 'bg-blue-50', name: 'Stittch member', username: '', photo: null, preview: prev, time: formatRequestTime(rt), unread: true, read: false, unreadCount: unreadCount || 1, _lastMsgAt: rt };
                primaryConvos.unshift(entry);
                convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: '', photo: null, preview: prev, otherUserId: row.sender_id };
                if (typeof refreshConvoAvatarFromProfile === 'function') refreshConvoAvatarFromProfile(convoId);
                changed = true;
                return;
              }
              const c = found.arr[found.idx];
              const rowTime = row.created_at ? new Date(row.created_at).getTime() : 0;
              // Trust the server's own "latest row per convo" query as ground truth rather than gating
              // on a locally-cached _lastMsgAt marker
              if (!rowTime) return;
              const isSysEvent = (row.text || '').startsWith(SYS_MSG_PREFIX);
              const previewText = isSysEvent ? row.text.slice(SYS_MSG_PREFIX.length)
                : (row.text || '').charAt(0) === '\u2064' ? msgGoneLabel(!!row.sender_id && String(row.sender_id) === String(myId))
                : row.voice_url ? '🎤 Voice message'
                : (Array.isArray(row.attachments) && row.attachments.length) ? convoAttachmentPreviewText(row.attachments, row.sender_id && String(row.sender_id) === String(myId), row.text)
                : (meetingChatParse(row.text).body || 'Attachment');
              if (!c.mentioned && convoId !== activeConvoId && data.some(r => r.convo_id === convoId && r.read === false && r.sender_id && String(r.sender_id) !== String(myId) && convoTextMentionsMe(r.text, convoMeta[convoId] || c))) { c.mentioned = true; changed = true; }
              // Already in sync (same moment or slightly newer locally, same text): nothing to do.
              if (Math.abs(rowTime - (c._lastMsgAt || 0)) < 5000 && c.preview === previewText) return;
              // The row already reflects something newer than the server's latest (a message still being
              // delivered): don't roll it back
              if ((c._lastMsgAt || 0) > rowTime + 5000) return;
              c.preview = previewText;
              c.time = formatRequestTime(rowTime);
              c._lastMsgAt = rowTime;
              const [moved] = found.arr.splice(found.idx, 1);
              found.arr.unshift(moved);
              changed = true;
            });
            if (changed) {
              queueSaveUserState();
              if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab();
            }
          } catch (e) { console.warn('Reconciling conversation order failed:', e); }
        }

        let messagesChannel = null;
        let messagesSubscribedForUserId = null;
        async function subscribeToIncomingMessages(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          try { loadUserBlocks(); } catch (e) {}
          if (messagesChannel && messagesSubscribedForUserId === myId) return;
          if (messagesChannel) { try { sb.removeChannel(messagesChannel); } catch (e) {  } messagesChannel = null; }
          messagesSubscribedForUserId = myId;
          const __msgCh = messagesChannel = sb.channel('messages:' + myId)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: MESSAGES_TABLE, filter: `recipient_id=eq.${myId}` }, (payload) => {
              handleIncomingMessage(payload.new);
            })
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: MESSAGES_TABLE, filter: `sender_id=eq.${myId}` }, (payload) => {
              handleMessageEditUpdate(payload.new);
              handleMessageReadUpdate(payload.new);
            })
            // The other person edited a message they sent me
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: MESSAGES_TABLE, filter: `recipient_id=eq.${myId}` }, (payload) => {
              handleMessageEditUpdate(payload.new);
            })
            // "Delete for everyone" can be triggered by either side of a conversation, so this user's
            // client needs to hear about a DELETE whether they were the sender or the recipient of the
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: MESSAGES_TABLE, filter: `recipient_id=eq.${myId}` }, (payload) => {
              handleIncomingMessageDelete(payload.old);
            })
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: MESSAGES_TABLE, filter: `sender_id=eq.${myId}` }, (payload) => {
              handleIncomingMessageDelete(payload.old);
            })
            .subscribe((status) => {
              if (__msgCh !== messagesChannel) return;
              if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                stitchResubscribeLive('messages');
              }
            });
        }

        // ---- Keep realtime alive: resubscribe when a channel drops, and catch up immediately ----
        let __liveResubTimer = null;
        function stitchResubscribeLive(which){
          if (__liveResubTimer) return;
          __liveResubTimer = setTimeout(async () => {
            __liveResubTimer = null;
            const sb = getSupabaseClient();
            if (!sb) return;
            try {
              if (which === 'messages' || which === 'all') {
                if (messagesChannel) { try { sb.removeChannel(messagesChannel); } catch (e) {} messagesChannel = null; }
                await subscribeToIncomingMessages();
              }
              if (which === 'connections' || which === 'all') {
                if (connectionUpdatesChannel) { try { sb.removeChannel(connectionUpdatesChannel); } catch (e) {} connectionUpdatesChannel = null; }
                await subscribeToConnectionUpdates();
              }
            } catch (e) {}
            try { pollForNewMessages(); } catch (e) {}
            try { stitchPollConnectionsNow(true); } catch (e) {}
          }, 1500);
        }
        function stitchLiveHealthCheck(){
          const bad = (ch) => !ch || ch.state !== 'joined';
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            if (typeof sb.realtime.setAuth === 'function') {
              sb.auth.getSession().then(({ data }) => {
                const t = data && data.session && data.session.access_token;
                if (t) { try { sb.realtime.setAuth(t); } catch (e) {} }
              }).catch(() => {});
            }
          } catch (e) {}
          if (bad(messagesChannel) || bad(connectionUpdatesChannel)) stitchResubscribeLive('all');
          else { try { pollForNewMessages(); } catch (e) {} try { stitchPollConnectionsNow(); } catch (e) {} }
        }
        setInterval(() => { if (!document.hidden) stitchLiveHealthCheck(); }, 20000);
        ['visibilitychange','online','focus','pageshow'].forEach(ev => {
          (ev === 'visibilitychange' ? document : window).addEventListener(ev, () => {
            if (ev === 'visibilitychange' && document.hidden) return;
            // focus + visibilitychange + pageshow fire together: run one check, not three
            if (window.__liveHealthDebounce) clearTimeout(window.__liveHealthDebounce);
            window.__liveHealthDebounce = setTimeout(stitchLiveHealthCheck, 400);
          });
        });

        let messagePollTimer = null;
        let lastPolledMessageId = 0;
        // Set once startMessagePolling has recorded the newest message id. Until then the poll must not run,
        // or it would treat the whole message history as brand new (a flood of banners on sign-in).
        let messagePollPrimed = false;

        async function pollForNewMessages(){
          if (isStitchTestAccount()) return;
          if (!messagePollPrimed) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          try {
            const { data, error } = await sb.from(MESSAGES_TABLE)
              .select('id,convo_id,sender_id,recipient_id,text,voice_url,voice_duration,attachments,created_at')
              .eq('recipient_id', myId)
              .gt('id', lastPolledMessageId)
              .order('id', { ascending: true })
              .limit(50);
            if (error || !data || !data.length) return;
            data.forEach(row => {
              if (row.id > lastPolledMessageId) lastPolledMessageId = row.id;
              handleIncomingMessage(row);
            });
          } catch (e) {  }
        }

        async function startMessagePolling(){
          if (messagePollTimer) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          try {
            const { data } = await sb.from(MESSAGES_TABLE)
              .select('id').eq('recipient_id', myId)
              .order('id', { ascending: false }).limit(1);
            if (data && data[0]) lastPolledMessageId = data[0].id;
            messagePollPrimed = true;
          } catch (e) {  }
          // Realtime delivers messages instantly
          messagePollTimer = setInterval(() => { if (!document.hidden) pollForNewMessages(); }, 10000);
          document.addEventListener('visibilitychange', () => { if (!document.hidden) pollForNewMessages(); });
        }

        // ---- Realtime message/collab event handlers ----
        function handleIncomingMessageDelete(row){
          if (!row) return;
          const convoId = row.convo_id;
          if (convoId && conversationMessages[convoId]) {
            const msgs = conversationMessages[convoId];
            const idx = msgs.findIndex(m => (row.local_id && m.localId === row.local_id) || (row.id != null && m.id === row.id));
            if (idx !== -1) {
              const [out] = msgs.splice(idx, 1);
              convoRerenderKeepScroll(convoId);
              convoPreviewAfterDelete(convoId, out.time);
              queueSaveUserState();
              return;
            }
          }
          // Realtime DELETE payloads only include the primary key unless the messages table has
          // REPLICA IDENTITY FULL, so convo_id can be missing here
          if (row.id == null) return;
          for (const cid in conversationMessages) {
            const msgs = conversationMessages[cid];
            const idx = msgs.findIndex(m => m.id === row.id);
            if (idx !== -1) {
              const [out] = msgs.splice(idx, 1);
              convoRerenderKeepScroll(cid);
              convoPreviewAfterDelete(cid, out.time);
              queueSaveUserState();
              return;
            }
          }
        }

        // An edit (by me on another device, or by the other person) arrives as an UPDATE with a new edited_at
        function handleMessageEditUpdate(row){
          if (!row || !row.edited_at || !row.convo_id) return;
          const convoId = row.convo_id;
          const msgs = conversationMessages[convoId];
          if (!msgs) return;
          const editedAt = new Date(row.edited_at).getTime();
          const m = msgs.find(x => x && ((row.id != null && x.id === row.id) || (row.local_id && x.localId === row.local_id)));
          if (!m || m.edited === editedAt) return;
          const raw = row.text || '';
          if (raw.startsWith(SYS_MSG_PREFIX)) return;
          if (raw.charAt(0) === '\u2064') {
            msgMakeGone(m); m.edited = editedAt;
            queueSaveUserState();
            convoPreviewAfterDelete(convoId, m.time);
            convoRerenderKeepScroll(convoId);
            if (convoId === activeConvoId) refreshConvoPinnedBar();
            return;
          }
          m.text = raw;
          m.edited = editedAt;
          queueSaveUserState();
          const found = (typeof findConvoAndArray === 'function') ? findConvoAndArray(convoId) : null;
          if (found && typeof syncConvoPreviewFromMessages === 'function' && syncConvoPreviewFromMessages(found.arr[found.idx])) {
            queueSaveUserState();
            if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab();
          }
          convoRerenderKeepScroll(convoId);
        }

        function handleMessageReadUpdate(row){
          if (!row || row.id == null || !row.read) return;
          const convoId = row.convo_id;
          const msgs = conversationMessages[convoId];
          if (!msgs) return;
          const m = msgs.find(x => x.id === row.id);
          if (!m || m.read) return;
          m.read = true;
          refreshConvoLogIfOpen(convoId);
        }

        function refreshConvoLogIfOpen(convoId){
          if (activeConvoId !== convoId) return;
          const log = document.getElementById('convo-log');
          if (log) { log.innerHTML = convoLogHTML(); log.scrollTop = log.scrollHeight; }
        }

        const COLLABORATIONS_TABLE = 'collaborations';
        const COLLAB_MEMBERS_TABLE = 'collaboration_members';

        // A new group's invite link needs its secret key straight away. Use the one the database made; if it made none, ask for one.
        // Never stops the group from being created: without a key the link works as before, and the next sync picks the key up.
        const collabInviteKeys = {};
        async function collabFetchInviteKey(id){
          try {
            const sb = getSupabaseClient();
            const { data } = await sb.from(COLLABORATIONS_TABLE).select('invite_key').eq('id', id).maybeSingle();
            let key = data && data.invite_key;
            if (!key) {
              const r = await sb.rpc('reset_collab_invite', { p_collab_id: id });
              key = !r.error && r.data && r.data.status === 'ok' ? r.data.key : null;
            }
            if (key) { collabInviteKeys[id] = key; if (convoMeta[id]) convoMeta[id].inviteKey = key; }
            return key || null;
          } catch (e) { return null; }
        }

        async function collabCreateRemote(id, name, photo, memberContacts, description, visibility){
          const sb = getSupabaseClient();
          const myId = await getCurrentUserId();
          if (!sb || !myId) return false;
          try {
            let { error: cErr } = await sb.from(COLLABORATIONS_TABLE)
              .insert({ id, name, description: description || null, photo: photo || null, created_by: myId, members_can_add: false, visibility: visibility === 'general' ? 'general' : 'private' });
            if (cErr && missingColumnFromError(cErr) === 'description') {
              ({ error: cErr } = await sb.from(COLLABORATIONS_TABLE)
                .insert({ id, name, photo: photo || null, created_by: myId, members_can_add: false }));
            }
            if (cErr && missingColumnFromError(cErr) === 'members_can_add') {
              ({ error: cErr } = await sb.from(COLLABORATIONS_TABLE)
                .insert({ id, name, photo: photo || null, created_by: myId }));
            }
            if (cErr) { console.warn('Collaboration did not sync to Supabase:', cErr); return false; }
            const rows = [{
              collab_id: id, user_id: myId,
              name: (typeof profileData !== 'undefined' && profileData.name) || 'You',
              avatar_bg: 'bg-blue-100', icon: 'user',
              photo: (typeof profileData !== 'undefined' && profileData.photo) || null,
            }];
            memberContacts.forEach(c => {
              if (c.otherUserId) rows.push({ collab_id: id, user_id: c.otherUserId, name: c.name, avatar_bg: c.avatarBg, icon: c.icon, photo: c.photo || null });
            });
            const { error: mErr } = await sb.from(COLLAB_MEMBERS_TABLE).upsert(rows, { onConflict: 'collab_id,user_id', ignoreDuplicates: true });
            if (mErr) console.warn('Collaboration members did not sync to Supabase:', mErr);
            await collabFetchInviteKey(id);
            return true;
          } catch (e) { console.warn('Creating collaboration threw an error:', e); return false; }
        }

        async function collabAddMembersRemote(id, name, newContacts){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const rows = newContacts.filter(c => c.otherUserId).map(c => ({ collab_id: id, user_id: c.otherUserId, name: c.name, avatar_bg: c.avatarBg, icon: c.icon, photo: c.photo || null }));
            if (rows.length) {
              const { error } = await sb.from(COLLAB_MEMBERS_TABLE).upsert(rows, { onConflict: 'collab_id,user_id', ignoreDuplicates: true });
              if (error) {
                console.warn('Adding collaboration members did not sync:', error);
                if (/COLLAB_FULL/.test(error.message || '')) openAppAlertModal('This private collaboration is full (500 members maximum).');
                return false;
              }
            }
            return true;
          } catch (e) { console.warn('Adding collaboration members threw an error:', e); return false; }
        }

        async function collabRemoveMemberRemote(id, userId){
          const sb = getSupabaseClient();
          if (!sb || !userId) return false;
          try {
            const { error } = await sb.from(COLLAB_MEMBERS_TABLE).delete().eq('collab_id', id).eq('user_id', userId);
            if (error) { console.warn('Removing collaboration member did not sync:', error); return false; }
            return true;
          } catch (e) { return false; }
        }

        async function collabDeleteRemote(id){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(COLLABORATIONS_TABLE).delete().eq('id', id);
            if (error) { console.warn('Deleting collaboration did not sync:', error); return false; }
            return true;
          } catch (e) { return false; }
        }

        async function collabUpdatePhotoRemote(id, photo){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { data, error } = await sb.from(COLLABORATIONS_TABLE).update({ photo }).eq('id', id).select('id');
            if (error || !data || !data.length) { console.warn('Collaboration photo did not sync:', error); return false; }
            return true;
          } catch (e) { return false; }
        }

        async function collabUpdateNameRemote(id, name){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(COLLABORATIONS_TABLE).update({ name }).eq('id', id);
            if (error) { console.warn('Collaboration name did not sync:', error); return false; }
            return true;
          } catch (e) { return false; }
        }

        async function collabUpdateDescriptionRemote(id, description){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(COLLABORATIONS_TABLE).update({ description: description || null }).eq('id', id);
            if (error) {
              if (missingColumnFromError(error) === 'description') return false;
              console.warn('Collaboration description did not sync:', error);
              return false;
            }
            return true;
          } catch (e) { return false; }
        }

        // "members_can_add" is a boolean column on the collaborations table (default false)
        // controlling whether non-creator members are allowed to add new people
        async function collabUpdateMembersCanAddRemote(id, allowed){
          const sb = getSupabaseClient();
          if (!sb) return { ok: false, reason: 'offline' };
          try {
            const { error } = await sb.from(COLLABORATIONS_TABLE).update({ members_can_add: allowed }).eq('id', id);
            if (error) {
              const badCol = missingColumnFromError(error);
              console.warn('Collaboration "members can add" setting did not sync -- add a `members_can_add boolean default false` column to the collaborations table to enable this:', error);
              return { ok: false, reason: badCol ? 'missing_column' : 'error' };
            }
            return { ok: true };
          } catch (e) { return { ok: false, reason: 'offline' }; }
        }

        // The saved copy of a person's chats leaves pictures out, so loading it used to wipe a group's photo until the next full load.
        // The photos are kept on this device as well and put back every time.
        let groupPhotos = null;
        function groupPhotoMap(){
          const uid = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser && _cachedAuthUser.id) || null;
          if (!groupPhotos || (uid && groupPhotos.uid !== uid)) {
            let s = null; try { s = JSON.parse(localStorage.getItem('stitchGroupPhotos') || 'null'); } catch (e) {}
            const m = s && uid && s.uid === uid && s.map ? s.map : {};
            groupPhotos = { uid, map: groupPhotos && !groupPhotos.uid ? Object.assign(m, groupPhotos.map) : m };
          }
          return groupPhotos.map;
        }
        function keepGroupPhoto(id, photo){
          const m = groupPhotoMap();
          if ((m[id] || null) === (photo || null)) return;
          if (photo) m[id] = photo; else delete m[id];
          try { if (groupPhotos.uid) localStorage.setItem('stitchGroupPhotos', JSON.stringify(groupPhotos)); } catch (e) {}
        }
        function fillGroupPhotos(){
          const m = groupPhotoMap();
          collabConvos.forEach(c => { if (c && !c.photo && m[c.id]) c.photo = m[c.id]; });
          Object.keys(m).forEach(id => { if (convoMeta[id] && !convoMeta[id].photo) convoMeta[id].photo = m[id]; });
        }

        async function loadMyCollaborations(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const myId = await getCurrentUserId();
            if (!myId) return;
            const { data: myRows, error: myErr } = await sb.from(COLLAB_MEMBERS_TABLE).select('collab_id').eq('user_id', myId);
            if (myErr || !myRows || !myRows.length) return;
            const ids = [...new Set(myRows.map(r => r.collab_id))];
            const [{ data: collabs, error: collabsErr }, { data: allMembers }] = await Promise.all([
              (async () => {
                let res = await sb.from(COLLABORATIONS_TABLE).select('id,name,photo,created_by,members_can_add,description,visibility,perms,parent_id,work_id,project,leader,invite_key,group_set').in('id', ids);
                if (res.error) res = await sb.from(COLLABORATIONS_TABLE).select('id,name,photo,created_by,members_can_add,description,visibility,perms,parent_id,work_id,project,leader,invite_key').in('id', ids);
                if (res.error) res = await sb.from(COLLABORATIONS_TABLE).select('id,name,photo,created_by,members_can_add,description,visibility,perms,parent_id,work_id,project,leader').in('id', ids);
                if (res.error) res = await sb.from(COLLABORATIONS_TABLE).select('id,name,photo,created_by,members_can_add,description,visibility').in('id', ids);
                if (res.error) {
                  res = await sb.from(COLLABORATIONS_TABLE).select('id,name,photo,created_by,members_can_add').in('id', ids);
                }
                return res;
              })(),
              sb.from(COLLAB_MEMBERS_TABLE).select('collab_id,user_id,name,avatar_bg,icon,photo,role').in('collab_id', ids).then(r => r.error ? sb.from(COLLAB_MEMBERS_TABLE).select('collab_id,user_id,name,avatar_bg,icon,photo').in('collab_id', ids) : r),
            ]);
            if (!collabs) return;
            const membersByCollab = {};
            (allMembers || []).forEach(r => { (membersByCollab[r.collab_id] = membersByCollab[r.collab_id] || []).push(r); });
            collabs.forEach(row => {
              const id = row.id;
              keepGroupPhoto(id, row.photo);
              const members = (membersByCollab[id] || []).map(m => ({
                otherUserId: m.user_id, name: m.name, avatarBg: m.avatar_bg || 'bg-blue-100', icon: m.icon || 'user', photo: m.photo || null, mine: m.user_id === myId,
                role: m.role || (m.user_id === row.created_by ? 'admin' : 'member'),
              }));
              const existing = convoMeta[id];
              const displayName = row.name || members.filter(m => !m.mine).map(m => m.name).slice(0, 3).join(', ') || 'Collaboration';
              convoMeta[id] = {
                icon: 'users', avatarBg: (existing && existing.avatarBg) || 'bg-emerald-100', name: displayName, photo: row.photo || null,
                preview: (existing && existing.preview) || 'Collaboration', members, createdBy: row.created_by, membersCanAdd: !!row.members_can_add,
                description: row.description || (existing && existing.description) || '', visibility: row.visibility || 'private',
                perms: row.perms || {}, inviteKey: row.invite_key || null, parentId: row.parent_id || null, workId: row.work_id || null, groupSet: row.group_set || '', project: row.project || '', leader: row.leader || null,
              };
              // a group inside a collaboration has its own chat, but it is reached from the collaboration, not listed in Messages
              if (row.parent_id) { if (!conversationMessages[id]) conversationMessages[id] = []; return; }
              // The person who made it reads "You created", everyone else "You were added"
              const iMadeIt = row.created_by === myId;
              if (!collabConvos.some(c => c.id === id)) {
                collabConvos.unshift({ id, icon: 'users', avatarBg: 'bg-emerald-100', name: displayName, photo: row.photo || null, preview: iMadeIt ? 'You created this collaboration' : 'You were added to this collaboration', time: formatRequestTime(Date.now()), ...(iMadeIt ? { unread: false } : { unread: true, read: false, unreadCount: 1 }) });
                if (!conversationMessages[id]) conversationMessages[id] = [{ from: 'them', text: iMadeIt ? `You created "${displayName}".` : `You were added to "${displayName}".`, time: Date.now() }];
              } else {
                const entry = collabConvos.find(c => c.id === id);
                if (entry) { entry.name = displayName; entry.photo = row.photo || null; }
              }
              // Put right the ones already saved with the wrong words
              if (iMadeIt) {
                const mine = collabConvos.find(c => c.id === id);
                if (mine && mine.preview === 'You were added to this collaboration') mine.preview = 'You created this collaboration';
                if (convoMeta[id].preview === 'You were added to this collaboration') convoMeta[id].preview = 'You created this collaboration';
                const first = (conversationMessages[id] || [])[0];
                if (first && first.from === 'them' && /^You were added to "/.test(first.text || '')) first.text = first.text.replace('You were added to', 'You created');
              }
            });
            const allMembersFlat = collabs.flatMap(row => (convoMeta[row.id] && convoMeta[row.id].members) || []);
            if (currentTab === 3 && !activeConvoId && typeof rerenderInboxList === 'function') rerenderInboxList();
            await refreshPhotosFromProfiles(allMembersFlat);
            queueSaveUserState();
          } catch (e) {  }
        }

        function applyRemoteCollabRemoval(id, toastTitle, toastBodyFor){
          if (!id) return;
          const wasPresent = [primaryConvos, requestConvos, collabConvos].some(arr => arr.some(c => c.id === id));
          const meta = convoMeta[id];
          [primaryConvos, requestConvos, collabConvos].forEach(arr => {
            const idx = arr.findIndex(c => c.id === id);
            if (idx !== -1) arr.splice(idx, 1);
          });
          delete convoMeta[id];
          delete conversationMessages[id];
          selectedConvos.delete(id);
          if (activeConvoId === id) { activeConvoId = null; closeOverlay(); }
          queueSaveUserState();
          if (currentTab === 3) renderInboxTab();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
          if (wasPresent && meta) pushBellNotification(toastTitle, toastBodyFor(meta.name || 'Collaboration'));
        }

        let collabMembersChannel = null;
        let collabMembersSubscribedForUserId = null;
        async function subscribeToCollabMembership(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (collabMembersChannel && collabMembersSubscribedForUserId === myId) return;
          if (collabMembersChannel) { try { sb.removeChannel(collabMembersChannel); } catch (e) {  } collabMembersChannel = null; }
          collabMembersSubscribedForUserId = myId;
          collabMembersChannel = sb.channel('collab-members:' + myId)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: COLLAB_MEMBERS_TABLE, filter: `user_id=eq.${myId}` }, async (payload) => {
              await loadMyCollaborations();
              if (currentTab === 3) renderInboxTab();
              if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
              const collabId = payload && payload.new && payload.new.collab_id;
              const meta = collabId && convoMeta[collabId];
              // Making one yourself is not news: only people someone else added get the notification
              if (meta && meta.createdBy !== myId) {
                pushInAppNotification('New collaboration', `You were added to "${meta.name}".`);
                if (typeof addNotif === 'function') {
                  addNotif({
                    type: 'group',
                    source: 'messages',
                    icon: 'users',
                    iconBg: 'bg-emerald-50',
                    iconClass: 'text-emerald-600',
                    name: meta.name,
                    message: `You were added to "${meta.name}"`,
                    convoId: collabId,
                  });
                }
              }
            })
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: COLLAB_MEMBERS_TABLE, filter: `user_id=eq.${myId}` }, (payload) => {
              const collabId = payload && payload.old && payload.old.collab_id;
              const meta = collabId && convoMeta[collabId];
              const groupName = meta && meta.name;
              if (groupName && typeof addNotif === 'function') {
                addNotif({
                  type: 'group',
                  source: 'messages',
                  icon: 'users',
                  iconBg: 'bg-red-50',
                  iconClass: 'text-red-500',
                  name: groupName,
                  message: `You were removed from "${groupName}"`,
                });
              }
              applyRemoteCollabRemoval(collabId, 'Removed from collaboration', name => `You were removed from "${name}".`);
            })
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: COLLABORATIONS_TABLE }, (payload) => {
              const collabId = payload && payload.old && payload.old.id;
              applyRemoteCollabRemoval(collabId, 'Collaboration deleted', name => `"${name}" was deleted.`);
            })
            // Keeps name/photo/creator/permission changes live for every member
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: COLLABORATIONS_TABLE }, (payload) => {
              const row = payload && payload.new;
              const meta = row && convoMeta[row.id];
              if (!meta) return;
              if (row.name) meta.name = row.name;
              // The database leaves a large unchanged value such as the photo out of a live update, which used to wipe it. No photo in
              // the update: keep the one we have and ask the database itself
              if (row.photo) { meta.photo = row.photo; keepGroupPhoto(row.id, row.photo); }
              else if (meta.photo) sb.from(COLLABORATIONS_TABLE).select('photo').eq('id', row.id).maybeSingle().then(r => {
                if (r.error || !r.data || r.data.photo || !convoMeta[row.id]) return;
                keepGroupPhoto(row.id, null); convoMeta[row.id].photo = null;
                const e2 = collabConvos.find(c => c.id === row.id); if (e2) e2.photo = null;
                if (currentTab === 3) rerenderInboxList();
              }, () => {});
              meta.createdBy = row.created_by;
              meta.membersCanAdd = !!row.members_can_add;
              const entry = collabConvos.find(c => c.id === row.id);
              if (entry) { entry.name = meta.name; entry.photo = meta.photo; }
              queueSaveUserState();
              if (activeConvoId === row.id && collabMembersOverlayOpen) openCollabMembers();
              if (currentTab === 3) renderInboxTab();
            })
            // Unlike the two INSERT/DELETE listeners above (filtered to `user_id=eq.myId`, i.e. only
            // fire for *my own* membership changing), these aren't filtered
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: COLLAB_MEMBERS_TABLE }, (payload) => {
              const row = payload && payload.new;
              if (!row || row.user_id === myId) return;
              const meta = convoMeta[row.collab_id];
              if (!meta || meta.icon !== 'users') return;
              if ((meta.members || []).some(m => m.otherUserId === row.user_id)) return;
              meta.members = (meta.members || []).concat([{
                otherUserId: row.user_id, name: row.name, avatarBg: row.avatar_bg || 'bg-blue-100',
                icon: row.icon || 'user', photo: row.photo || null, mine: false,
              }]);
              queueSaveUserState();
              refreshConvoStatusLine(row.collab_id);
              if (activeConvoId === row.collab_id) {
                if (collabMembersOverlayOpen) openCollabMembers();
                else if (collabProfileOverlayOpen) renderConvoProfile();
              }
            })
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: COLLAB_MEMBERS_TABLE }, (payload) => {
              const row = payload && payload.old;
              if (!row || row.user_id === myId) return;
              const meta = convoMeta[row.collab_id];
              if (!meta || meta.icon !== 'users') return;
              const before = (meta.members || []).length;
              meta.members = (meta.members || []).filter(m => m.otherUserId !== row.user_id);
              if (meta.members.length === before) return;
              queueSaveUserState();
              refreshConvoStatusLine(row.collab_id);
              if (activeConvoId === row.collab_id) {
                if (collabMembersOverlayOpen) openCollabMembers();
                else if (collabProfileOverlayOpen) renderConvoProfile();
              }
            })
            .subscribe();
        }

        let incomingCallChannel = null;
        let incomingCallSubscribedForUserId = null;
        let incomingCallInfo = null; 
        let incomingCallRingTimeout = null;

        let ringAudioCtx = null;
        let ringIntervalId = null;
        let ringVibrateId = null;
        // ---- Call ringtone sound effects ----
        function getRingAudioCtx(){
          if (!ringAudioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) ringAudioCtx = new Ctx();
          }
          return ringAudioCtx;
        }
        function playRingBurst(){
          if (typeof soundMuted !== 'undefined' && soundMuted) return;
          const ctx = getRingAudioCtx();
          if (!ctx) return;
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          const t0 = ctx.currentTime;
          const burstDuration = 1.8;
          [440, 480].forEach((freq) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0, t0);
            gain.gain.linearRampToValueAtTime(0.12, t0 + 0.05);
            gain.gain.setValueAtTime(0.12, t0 + burstDuration - 0.1);
            gain.gain.linearRampToValueAtTime(0.0001, t0 + burstDuration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + burstDuration + 0.03);
          });
        }
        // Each ring "burst" tries the device's own ringtone first (native system sound, or the
        // browser's Notification sound on the web app) and only falls back to the synthesized tone
        function playDeviceRingBurst(callerName, callerPhoto){
          if (typeof soundMuted !== 'undefined' && soundMuted) return;
          if (typeof playDeviceNotificationSound === 'function') {
            playDeviceNotificationSound(callerName || 'Incoming call', 'is calling you\u2026', { channelId: 'calls', tag: 'incoming-call', icon: callerPhoto }).then(played => {
              if (!played) playRingBurst();
            });
          } else {
            playRingBurst();
          }
        }
        // A real ringtone file, looped for as long as the call rings. If the browser refuses to
        // play it (no tap on the page yet, or muted), fall back to the device notification sound.
        let ringtoneAudioEl = null;
        function getRingtoneAudio(){
          if (!ringtoneAudioEl) {
            try {
              ringtoneAudioEl = new Audio('/assets/ringtone.mp3?v=bass2');
              ringtoneAudioEl.loop = true;
              ringtoneAudioEl.preload = 'auto';
              ringtoneAudioEl.volume = 1;
            } catch (e) { ringtoneAudioEl = null; }
          }
          return ringtoneAudioEl;
        }
        function startIncomingCallRingtone(){
          stopIncomingCallRingtone();
          const callerName = (incomingCallInfo && incomingCallInfo.callerName) || 'Someone';
          const callerPhoto = (incomingCallInfo && incomingCallInfo.callerPhoto) || null;
          const muted = (typeof soundMuted !== 'undefined' && soundMuted);
          const deviceFallback = () => {
            playDeviceRingBurst(callerName, callerPhoto);
            ringIntervalId = setInterval(() => playDeviceRingBurst(callerName, callerPhoto), 4000);
          };
          if (!muted) {
            const a = getRingtoneAudio();
            if (a) {
              try {
                a.currentTime = 0;
                const pr = a.play();
                if (pr && pr.then) pr.catch(() => { if (incomingCallInfo) deviceFallback(); });
              } catch (e) { deviceFallback(); }
            } else { deviceFallback(); }
          }
          const buzz = () => { if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400, 200, 400]); };
          buzz();
          ringVibrateId = setInterval(buzz, 4000);
        }
        // Take any "is calling you" phone notification (and its repeating ring) off the screen
        function closeCallNotifications(convoId){
          try {
            if (!('serviceWorker' in navigator)) return;
            navigator.serviceWorker.getRegistration().then(reg => {
              if (!reg || !reg.getNotifications) return;
              reg.getNotifications({ tag: 'call-' + convoId }).then(list => list.forEach(n => n.close()));
              reg.getNotifications({ tag: 'incoming-call' }).then(list => list.forEach(n => n.close()));
            }).catch(() => {});
          } catch (e) {}
        }
        function stopIncomingCallRingtone(){
          try { if (incomingCallInfo && incomingCallInfo.convoId) closeCallNotifications(incomingCallInfo.convoId); } catch (e) {}
          if (ringIntervalId) { clearInterval(ringIntervalId); ringIntervalId = null; }
          if (ringVibrateId) { clearInterval(ringVibrateId); ringVibrateId = null; }
          try { if (ringtoneAudioEl) { ringtoneAudioEl.pause(); ringtoneAudioEl.currentTime = 0; } } catch (e) {}
          if (navigator.vibrate) navigator.vibrate(0);
          // take the "is calling you" notification off the screen once the ringing stops
          try {
            if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then(reg => {
              if (reg && reg.getNotifications) reg.getNotifications({ tag: 'incoming-call' }).then(list => list.forEach(n => n.close()));
            }).catch(() => {});
          } catch (e) {  }
        }

        async function subscribeToIncomingCalls(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (incomingCallChannel && incomingCallSubscribedForUserId === myId) return;
          if (incomingCallChannel) { try { sb.removeChannel(incomingCallChannel); } catch (e) {  } incomingCallChannel = null; }
          incomingCallSubscribedForUserId = myId;
          incomingCallChannel = sb.channel('incoming-calls:' + myId, { config: { private: true, broadcast: { self: false } } })
            .on('broadcast', { event: 'ring' }, ({ payload }) => handleIncomingCallRing(payload))
            .on('broadcast', { event: 'response' }, ({ payload }) => handleCallResponse(payload))
            .on('broadcast', { event: 'cancel' }, ({ payload }) => handleCallCancel(payload))
            .on('broadcast', { event: 'attempt' }, ({ payload }) => handleCallAttempt(payload))
            .on('broadcast', { event: 'ended' }, ({ payload }) => handleCallEndedByPeer(payload))
            .subscribe();
        }

        // ---- Incoming call signaling (ring/accept/decline) ----
        function broadcastToUserChannel(userId, event, payload){
          const sb = getSupabaseClient();
          if (!sb || !userId) return;
          // The database delivers it: it checks that I may reach this person about this call and puts my real id and name on it.
          // One at a time per person, so a cancel can never overtake its ring.
          const go = () => sb.rpc('ring_user', { p_to: userId, p_event: event, p_payload: payload }).then(r => { if (r && r.error) console.warn('Call signal not sent:', event, r.error.message); }, () => {});
          outboundCallQueue[userId] = (outboundCallQueue[userId] || Promise.resolve()).then(go);
        }
        const outboundCallQueue = {};

        // Someone who isn't a connection never gets a ringing phone: they get a silent notice instead
        async function sendCallAttempt(otherUserId, type, convoId){
          const myId = await getCurrentUserId();
          if (!myId || !otherUserId) return;
          const callerName = (typeof profileData !== 'undefined' && (profileData.name || profileData.username)) || 'Someone';
          broadcastToUserChannel(otherUserId, 'attempt', {
            fromUserId: myId, type, convoId, callerName,
            callerPhoto: (typeof profileData !== 'undefined' && profileData.photo) || null,
          });
          sendPushTo(otherUserId, {
            title: `${callerName} tried to reach you`,
            body: 'Accept their connection request to talk',
            tag: 'call-attempt-' + myId,
            data: { kind: 'notification', type: 'connect_request' },
          });
        }
        function handleCallAttempt(payload){
          if (!payload || !payload.fromUserId) return;
          const kind = payload.type === 'video' ? 'video' : 'voice';
          addNotif({
            id: 'call-attempt-' + payload.fromUserId + '-' + Math.floor(Date.now() / 60000),
            type: 'call_attempt',
            icon: 'phone',
            iconBg: 'bg-red-50',
            iconClass: 'text-red-500',
            name: payload.callerName || 'Someone',
            message: `Tried to ${kind === 'video' ? 'video ' : ''}call you. Accept their connection request to talk.`,
            otherUserId: payload.fromUserId,
          });
          const c = convoArrays().flat().find(x => x && x.otherUserId === payload.fromUserId);
          if (c) logCallEvent(c.id, `Missed ${kind} call`, 'in');
        }

        async function sendCallRing(convoId, type, otherUserId, silent){
          const myId = await getCurrentUserId();
          if (!myId) return;
          const callerName = (typeof profileData !== 'undefined' && profileData.username) || (typeof profileData !== 'undefined' && profileData.name) || 'Someone';
          const meta = convoMeta[convoId];
          const isGroup = !!(meta && meta.icon === 'users');
          broadcastToUserChannel(otherUserId, 'ring', {
            convoId, type, fromUserId: myId,
            callerName,
            callerPhoto: (typeof profileData !== 'undefined' && profileData.photo) || null,
            groupName: isGroup ? meta.name : null,
            silent: !!silent,
          });
          if (silent) {
            // Not connected: no ringing push, just a quiet "tried to reach you"
            sendPushTo(otherUserId, {
              title: `${callerName} tried to reach you`,
              body: 'Accept their connection request to talk',
              tag: 'call-attempt-' + myId,
              data: { kind: 'notification', type: 'connect_request' },
            });
            return;
          }
          sendPushTo(otherUserId, {
            title: isGroup ? `${callerName} is calling "${meta.name}"` : `${callerName} is calling you`,
            body: type === 'video' ? 'Incoming video call' : 'Incoming voice call',
            tag: 'call-' + convoId,
            data: { kind: 'call', sentAt: Date.now(), convoId, type, fromUserId: myId, callerName: String(callerName).slice(0, 60), groupName: isGroup ? String(meta.name || '').slice(0, 60) : '' },
          });
        }

        function logCallEvent(convoId, text, dir){
          if (!convoId) return;
          if (!conversationMessages[convoId]) conversationMessages[convoId] = [];
          conversationMessages[convoId].push({ from: 'system', text, time: Date.now(), ...(dir ? { callDir: dir } : {}) });
          queueSaveUserState();
          const found = findConvoAndArray(convoId);
          if (found) {
            const [c] = found.arr.splice(found.idx, 1);
            c.preview = text; c.time = formatRequestTime(Date.now()); c._lastMsgAt = Date.now();
            if (dir !== 'out' && !convoIsInView(convoId)) { c.unread = true; c.read = false; c.unreadCount = (c.unreadCount || 0) + 1; c.callUnread = (c.callUnread || 0) + 1; }
            found.arr.unshift(c);
          }
          if (convoMeta[convoId]) convoMeta[convoId].preview = text;
          if (activeConvoId === convoId) {
            const log = document.getElementById('convo-log');
            if (log) { log.innerHTML = convoLogHTML(); log.scrollTop = log.scrollHeight; }
          }
          const inboxList = document.getElementById('inbox-list');
          if (inboxList) inboxList.innerHTML = inboxContent();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
          if (typeof refreshInboxFilterBar === 'function') refreshInboxFilterBar();
        }

        function addMissedCallNotif(info){
          if (!info || !info.convoId) return;
          const callerName = info.callerName || 'Someone';
          const kind = info.type === 'video' ? 'video' : 'voice';
          addNotif({
            type: 'missed_call',
            icon: 'phone',
            iconBg: 'bg-red-50',
            iconClass: 'text-red-500',
            name: callerName,
            message: `Missed ${kind} call${info.groupName ? ` in "${info.groupName}"` : ''}`,
            otherUserId: info.fromUserId || null,
            convoId: info.convoId,
          });
        }

        async function sendCallResponse(convoId, toUserId, response){
          const myId = await getCurrentUserId();
          broadcastToUserChannel(toUserId, 'response', { convoId, response, fromUserId: myId });
        }

        async function sendCallCancel(convoId, toUserId){
          const myId = await getCurrentUserId();
          broadcastToUserChannel(toUserId, 'cancel', { convoId, fromUserId: myId });
        }

        // Interview video calls use a synthetic conversation id
        // ("interview-<jobId>-<applicantId>") that isn't in anyone's inbox
        function ensureInterviewConvoMeta(convoId, otherUserId, name, photo){
          if (!convoId) return;
          if (!convoMeta[convoId]) {
            convoMeta[convoId] = { id: convoId, otherUserId: otherUserId || null, icon: 'user', avatarBg: 'bg-blue-50', name: name || 'Interview', username: '', photo: photo || null, preview: '' };
          } else {
            if (otherUserId) convoMeta[convoId].otherUserId = otherUserId;
            if (name) convoMeta[convoId].name = name;
            if (photo) convoMeta[convoId].photo = photo;
          }
        }

        // One-to-one calls are for accepted connections only. Messaging someone doesn't connect you.
        // Group calls, meetings and interviews skip this check. The server's list wins.
        async function isAcceptedConnectionWith(userId){
          if (!userId) return false;
          const sb = getSupabaseClient();
          const me = sb ? await getCachedAuthUser().catch(() => null) : null;
          if (!sb || !me) return isUserInMyNetwork(userId);
          try {
            const [a, b] = await Promise.all([
              sb.from(CONNECTION_REQUESTS_TABLE).select('status').eq('from_user', me.id).eq('to_user', userId).eq('status', 'accepted').limit(1),
              sb.from(CONNECTION_REQUESTS_TABLE).select('status').eq('to_user', me.id).eq('from_user', userId).eq('status', 'accepted').limit(1),
            ]);
            if (a.error || b.error) return isUserInMyNetwork(userId);
            return !!((a.data && a.data.length) || (b.data && b.data.length));
          } catch (e) { return isUserInMyNetwork(userId); }
        }
        function callNeedsConnection(convoId, meta){
          const id = String(convoId || '');
          if (id.indexOf('interview-') === 0) return false;
          if (meta && meta.icon === 'users') return false;
          if (typeof isMeetingConvo === 'function' && isMeetingConvo(convoId)) return false;
          return !!(meta && meta.otherUserId);
        }

        async function handleIncomingCallRing(payload){
          // Rings arrive on my own private channel, which only the database can write to: it has already checked the caller and the group
          if (!payload || !payload.convoId) return;
          if (String(payload.convoId).indexOf('interview-') === 0) {
            ensureInterviewConvoMeta(payload.convoId, payload.fromUserId, payload.callerName, payload.callerPhoto);
            // Already waiting in this same interview call -- the other side will connect on their own.
            if (callState.convoId === payload.convoId) return;
          } else if (!payload.groupName) {
            // A one-to-one call from someone I'm not connected to never rings.
            const ok = await isAcceptedConnectionWith(payload.fromUserId);
            // Silenced for me: no ring, no decline sent back (their side just keeps ringing as normal)
            if (!ok) { handleCallAttempt(payload); return; }
          }
          if (callState.convoId || incomingCallInfo) {
            sendCallResponse(payload.convoId, payload.fromUserId, 'busy');
            return;
          }
          incomingCallInfo = payload;
          openOverlay('incomingCall');
          startIncomingCallRingtone();
          clearTimeout(incomingCallRingTimeout);
          incomingCallRingTimeout = setTimeout(() => declineIncomingCall(true), 45000);
        }

        function handleCallResponse(payload){
          if (!payload || !callState.convoId || payload.convoId !== callState.convoId || callState.connected) return;
          if (payload.response === 'declined' || payload.response === 'busy' || payload.response === 'missed') {
            if (callState.pendingRingTargets) {
              callState.pendingRingTargets.delete(payload.fromUserId);
              if (callState.pendingRingTargets.size > 0) return;
            }
            const label = payload.response === 'busy' ? 'Line busy' : payload.response === 'missed' ? 'No answer' : 'Call declined';
            callState.statusOverride = label;
            logCallEvent(callState.convoId, `${callState.type === 'video' ? 'Video' : 'Voice'} call, ${String(label).toLowerCase()}`, 'out');
            const screen = document.getElementById('call-screen');
            if (screen) screen.outerHTML = callHTML();
            setTimeout(() => endCall(), 1400);
          }
        }

        // The other person hung up a connected one-to-one call: end it here at once, without waiting
        // for the media connection to notice
        function handleCallEndedByPeer(payload){
          if (!payload || !callState.convoId || payload.convoId !== callState.convoId || !callState.connected) return;
          if (isMeetingConvo(callState.convoId)) return;
          const peers = Object.values(callPeers);
          if (peers.length > 1) return;
          // Someone who already left a call with several people: the one still here is not the one who hung up
          if (peers.length && peers[0].userId && peers[0].userId !== payload.fromUserId) return;
          endCall(true);
        }

        function handleCallCancel(payload){
          if (!payload || !incomingCallInfo || incomingCallInfo.convoId !== payload.convoId || incomingCallInfo.fromUserId !== payload.fromUserId) return;
          stopIncomingCallRingtone();
          clearTimeout(incomingCallRingTimeout); incomingCallRingTimeout = null;
          logCallEvent(payload.convoId, `Missed ${incomingCallInfo.type === 'video' ? 'video' : 'voice'} call`, 'in');
          addMissedCallNotif({ convoId: payload.convoId, type: incomingCallInfo.type, fromUserId: incomingCallInfo.fromUserId, callerName: incomingCallInfo.callerName, groupName: incomingCallInfo.groupName });
          incomingCallInfo = null;
          closeOverlay();
        }

        function acceptIncomingCall(){
          if (!incomingCallInfo) return;
          if (typeof blockIfOffline === 'function' && blockIfOffline()) return;
          stopIncomingCallRingtone();
          clearTimeout(incomingCallRingTimeout); incomingCallRingTimeout = null;
          const { convoId, type } = incomingCallInfo;
          incomingCallInfo = null;
          if (!conversationMessages[convoId]) conversationMessages[convoId] = [];
          activeConvoId = convoId;
          startCall(convoId, type, true);
        }

        const CALL_SCREEN_BG_IMAGE = 'data:image/jpeg;base64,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';

        function declineIncomingCall(isTimeout, fromPopState){
          stopIncomingCallRingtone();
          clearTimeout(incomingCallRingTimeout); incomingCallRingTimeout = null;
          if (!incomingCallInfo) { closeOverlay(fromPopState); return; }
          const { convoId, type, fromUserId, callerName, groupName } = incomingCallInfo;
          sendCallResponse(convoId, fromUserId, isTimeout ? 'missed' : 'declined');
          logCallEvent(convoId, isTimeout ? `Missed ${type === 'video' ? 'video' : 'voice'} call` : `${type === 'video' ? 'Video' : 'Voice'} call declined`, 'in');
          if (isTimeout) addMissedCallNotif({ convoId, type, fromUserId, callerName, groupName });
          incomingCallInfo = null;
          closeOverlay(fromPopState);
        }

        const CALL_REMINDER_DELAY_MS = 10 * 60 * 1000;
        function remindMeIncomingCall(){
          if (!incomingCallInfo) return;
          stopIncomingCallRingtone();
          clearTimeout(incomingCallRingTimeout); incomingCallRingTimeout = null;
          const info = incomingCallInfo;
          sendCallResponse(info.convoId, info.fromUserId, 'missed');
          logCallEvent(info.convoId, `Missed ${info.type === 'video' ? 'video' : 'voice'} call`, 'in');
          addMissedCallNotif({ convoId: info.convoId, type: info.type, fromUserId: info.fromUserId, callerName: info.callerName, groupName: info.groupName });
          incomingCallInfo = null;
          closeOverlay();
          setTimeout(() => {
            addNotif({
              type: 'info',
              icon: 'clock',
              iconBg: 'bg-amber-50',
              iconClass: 'text-amber-600',
              name: info.callerName || 'Someone',
              message: `Reminder: call ${info.callerName || 'them'} back`,
              otherUserId: info.fromUserId,
              convoId: info.convoId,
            });
          }, CALL_REMINDER_DELAY_MS);
          if (typeof openAppAlertModal === 'function') {
            openAppAlertModal(`We'll remind you to call ${escapeHtml(info.callerName || 'them')} back in 10 minutes.`);
          }
        }

        function messageIncomingCall(){
          if (!incomingCallInfo) return;
          clearTimeout(incomingCallRingTimeout); incomingCallRingTimeout = null;
          const info = incomingCallInfo;
          sendCallResponse(info.convoId, info.fromUserId, 'declined');
          logCallEvent(info.convoId, `${info.type === 'video' ? 'Video' : 'Voice'} call declined`, 'in');
          incomingCallInfo = null;
          closeOverlay();
          if (info.convoId && typeof openConversation === 'function') openConversation(info.convoId);
        }

        function incomingCallHTML(){
          const info = incomingCallInfo || {};
          const isVideo = info.type === 'video';
          return cuIncomingHTML({
            kicker: `Incoming ${isVideo ? 'video' : 'voice'} call`,
            name: info.callerName || 'Someone',
            sub: info.groupName ? `is calling in "${info.groupName}"\u2026` : 'is calling\u2026',
            avatar: avatarInnerHTML({ photo: info.callerPhoto, icon: 'user', name: info.callerName }, 'w-16 h-16 text-gray-400'),
            declineAction: 'declineIncomingCall()',
            acceptAction: 'acceptIncomingCall()',
            acceptIcon: isVideo ? 'video' : 'phoneOutline',
            acceptLabel: 'Accept',
            quick: !info.groupName
          });
        }

        // ---- Opening/reading a conversation thread ----
        // A chat only counts as "being looked at" while it is open AND this tab/window is actually showing.
        // Otherwise (another desktop tab, minimised window, phone locked) new messages must still raise the
        // unread count and the notification.
        function convoIsInView(convoId){
          return activeConvoId === convoId && !document.hidden && (typeof currentOverlayKind === 'undefined' || currentOverlayKind === 'conversation');
        }
        function clearActiveConvoUnreadIfVisible(){
          if (!activeConvoId || !convoIsInView(activeConvoId)) return;
          const f = findConvoAndArray(activeConvoId);
          if (f && (f.arr[f.idx].unread || f.arr[f.idx].unreadCount)) {
            f.arr[f.idx].unread = false; f.arr[f.idx].read = true; f.arr[f.idx].unreadCount = 0; f.arr[f.idx].mentioned = false;
            queueSaveUserState();
            try { markGroupConvoMessagesRead(activeConvoId); } catch (e) {}
            if (typeof markNotifsReadForConvo === 'function') markNotifsReadForConvo(activeConvoId);
            const inboxList = document.getElementById('inbox-list');
            if (inboxList) inboxList.innerHTML = inboxContent();
            if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
          }
        }
        document.addEventListener('visibilitychange', clearActiveConvoUnreadIfVisible);
        window.addEventListener('focus', clearActiveConvoUnreadIfVisible);
        function handleIncomingMessage(row){
          // Test/reviewer account: never take in messages from real users
          if (isStitchTestAccount()) return;
          if (!row || !row.convo_id) return;
          // Nothing from someone I blocked, or who blocked me
          if (row.sender_id && isBlockedWith(row.sender_id)) return;
          const convoId = row.convo_id;
          if (!conversationMessages[convoId]) conversationMessages[convoId] = [];
          if (row.id != null && conversationMessages[convoId].some(m => m.id === row.id)) return;
          const rawText = row.text || '';
          const isSysEvent = rawText.startsWith(SYS_MSG_PREFIX);
          const isVoice = !isSysEvent && !!row.voice_url;
          const hasAttachments = !isSysEvent && Array.isArray(row.attachments) && row.attachments.length > 0;
          conversationMessages[convoId].push({
            id: row.id,
            localId: row.local_id || undefined,
            edited: row.edited_at ? new Date(row.edited_at).getTime() : undefined,
            from: isSysEvent ? 'system' : 'them',
            fromUser: row.sender_id || undefined,
            text: isSysEvent ? rawText.slice(SYS_MSG_PREFIX.length) : rawText,
            voice: isVoice ? sanitizeChatVoice({ src: row.voice_url, duration: row.voice_duration || 0 }) : undefined,
            attachments: hasAttachments ? sanitizeChatAttachments(row.attachments) : undefined,
            time: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
          });
          queueSaveUserState();
          const previewText = isSysEvent ? rawText.slice(SYS_MSG_PREFIX.length) : (isVoice ? '🎤 Voice message' : hasAttachments ? convoAttachmentPreviewText(row.attachments, false, row.text) : (meetingChatParse(row.text).body || 'Attachment'));
          if (!isSysEvent && convoIsInView(convoId) && row.sender_id) markConvoMessagesRead(convoId, row.sender_id);

          let found = findConvoAndArray(convoId);
          let c = null;
          // Someone who isn't a connection replied to my glimpse: no chat exists here yet, so
          // start one with their profile picture and name so it can be opened like any other
          if (!found && !isSysEvent && row.sender_id && String(convoId).indexOf('dm-') === 0) {
            const entry = { id: convoId, otherUserId: row.sender_id, icon: 'user', avatarBg: 'bg-blue-50', name: 'Stittch member', username: '', photo: null, preview: previewText, time: formatRequestTime(Date.now()), unread: true, read: false, unreadCount: 0 };
            primaryConvos.unshift(entry);
            convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: null, preview: previewText, otherUserId: row.sender_id };
            refreshConvoAvatarFromProfile(convoId);
            found = findConvoAndArray(convoId);
          }
          if (found) {
            [c] = found.arr.splice(found.idx, 1);
            c.preview = previewText;
            c.time = formatRequestTime(Date.now()); c._lastMsgAt = Date.now();
            if (!convoIsInView(convoId)) {
              c.unread = true; c.read = false; c.unreadCount = (c.unreadCount || 0) + 1;
              if (!isSysEvent && convoTextMentionsMe(rawText, convoMeta[convoId] || c)) c.mentioned = true;
            }
            found.arr.unshift(c);
          }

          if (activeConvoId === convoId) {
            const log = document.getElementById('convo-log');
            if (log) { log.innerHTML = convoLogHTML(); log.scrollTop = log.scrollHeight; }
            convoForMeSync();
          }
          // A message that was sent a while ago (caught up on sign-in or after the phone was asleep) is added to
          // the chat quietly: no banner, chime or new notification. Push already told the person at the time.
          const msgAgeMs = row.created_at ? (Date.now() - Date.parse(row.created_at)) : 0;
          const msgIsStale = isFinite(msgAgeMs) && msgAgeMs > 120000;
          if (!convoIsInView(convoId) && !msgIsStale) (async () => {
            if (typeof addNotif === 'function') {
              const meta = convoMeta[convoId] || {};
              const isGroup = meta.icon === 'users';
              let senderName = meta.name || (c && c.name) || '';
              // No real name known yet (placeholder or empty): look the person up so the alert names them
              if (!isGroup && (!senderName || senderName === 'Stittch member' || senderName === 'Stitch member' || senderName === 'someone')) {
                try {
                  const uid = meta.otherUserId || (c && c.otherUserId) || row.sender_id;
                  const sb = getSupabaseClient();
                  if (sb && uid) {
                    const { data: prof } = await sb.from(PUBLIC_PROFILES_TABLE).select('name,username').eq('user_id', uid).maybeSingle();
                    senderName = (prof && (prof.name || prof.username)) || '';
                    if (senderName && convoMeta[convoId]) { convoMeta[convoId].name = senderName; if (c) c.name = senderName; }
                  }
                } catch (e) {}
              }
              if (!senderName) senderName = 'New message';
              const forMe = isGroup && !isSysEvent ? convoTextMentions(rawText, convoMyNames(meta)) : '';
              const groupSender = ((meta.members || []).find(m => m && m.otherUserId === row.sender_id) || {}).name || 'Someone';
              addNotif(isSysEvent ? {
                type: 'group',
                source: 'messages',
                icon: 'users',
                iconBg: 'bg-emerald-50',
                iconClass: 'text-emerald-600',
                name: senderName,
                message: previewText,
                convoId,
              } : {
                type: 'message',
                source: 'messages',
                icon: isGroup ? 'users' : 'comment',
                iconBg: 'bg-emerald-50',
                iconClass: 'text-emerald-600',
                name: senderName,
                message: isGroup && forMe ? `${groupSender} ${forMe === 'reply' ? 'replied to you' : 'tagged you'} in "${senderName}"` : isGroup ? `New message in "${senderName}"` : (senderName === 'New message' ? 'You have a new message' : `New message from ${senderName}`),
                body: previewText,
                convoId,
                otherUserId: meta.otherUserId || (c && c.otherUserId),
              });
            }
          })();
          if (convoMeta[convoId]) convoMeta[convoId].preview = previewText;
          const inboxList = document.getElementById('inbox-list');
          if (inboxList) inboxList.innerHTML = inboxContent();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
          if (typeof refreshInboxFilterBar === 'function') refreshInboxFilterBar();
        }

        let conversationMessages = {}; 
        let activeConvoId = null;
        // True when the currently-open conversation was opened from outside the Messaging tab
        let convoOpenedOutsideMessaging = false;

        function closeConversationOverlay(fromPopState){
          try { if (typeof msgSelCleanup === 'function') msgSelCleanup(); } catch (e) {}
          if (convoRecording) stopConvoVoiceNote(false);
          if (activeConvoId) { markGroupConvoMessagesRead(activeConvoId); saveUserStateNow(); }
          if (activeConvoId && window.__convoNewAnchor) delete window.__convoNewAnchor[activeConvoId];
          // Leaving a group's chat goes back to its collaboration, not to Messages
          try {
            const gm = activeConvoId && convoMeta[activeConvoId];
            if (gm && gm.parentId && convoMeta[gm.parentId]) { const pid = gm.parentId; setTimeout(() => openConversation(pid), 0); if (!fromPopState) return; }
          } catch (e) {}
          // Festus opened from a lesson: back returns to that lesson, where they were reading
          if (window.__festusLesson && window.TC && TC.backToLesson(fromPopState)) return;
          const openedOutside = convoOpenedOutsideMessaging;
          convoOpenedOutsideMessaging = false;
          // Always land on the Messaging tab for a chat opened from outside Messaging (e.g. tapping
          // "Message" on someone's Discover profile)
          if (openedOutside && typeof switchTab === 'function') { switchTab(3, true); return; }
          closeOverlay(fromPopState);
        }


        function openConversation(id){
          try { if (typeof msgSelCleanup === 'function') msgSelCleanup(); } catch (e) {}
          convoOpenedOutsideMessaging = currentTab !== 3; window.__festusLesson = null;
          activeConvoId = id;
          if (!conversationMessages[id]) {
            conversationMessages[id] = [];
          }
          const found = findConvoAndArray(id);
          // Remember how many messages were new on open so the log can show a "N unread messages" pill
          window.__convoNewAnchor = window.__convoNewAnchor || {};
          window.__convoNewAnchor[id] = (found && found.arr[found.idx].unread && !found.arr[found.idx].read) ? Math.max(1, found.arr[found.idx].unreadCount || 1) : 0;
          const newCount = window.__convoNewAnchor[id]; delete convoForMe[id]; convoForMeCollect(id, newCount);
          if (found && found.arr[found.idx].unread) {
            found.arr[found.idx].unread = false;
            found.arr[found.idx].read = true;
            found.arr[found.idx].unreadCount = 0;
            found.arr[found.idx].mentioned = false;
            queueSaveUserState();
            saveUserStateNow();
          }
          if (typeof markNotifsReadForConvo === 'function') markNotifsReadForConvo(id);
          markGroupConvoMessagesRead(id);
          {
            const m0 = convoMeta[id];
            window.__convoHistoryLoading = window.__convoHistoryLoading || {};
            if (m0 && (m0.otherUserId || m0.icon === 'users') && !(conversationMessages[id] || []).length) window.__convoHistoryLoading[id] = true;
          }
          openOverlay('conversation');
          requestAnimationFrame(() => {
            const log = document.getElementById('convo-log');
            if (log) log.scrollTop = log.scrollHeight;
          });
          initConvoJumpToLatestButton();
          const inboxList = document.getElementById('inbox-list');
          if (inboxList) inboxList.innerHTML = inboxContent();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
          if (typeof refreshInboxFilterBar === 'function') refreshInboxFilterBar();

          const meta = convoMeta[id];
          const isGroupConvo = !!(meta && meta.icon === 'users');
          if (meta && (meta.otherUserId || isGroupConvo)) {
            // loadConversationHistory is keyed purely on convo_id, so it already works for group chats
            loadConversationHistory(id).catch(() => {}).then(() => {
              if (window.__convoHistoryLoading) delete window.__convoHistoryLoading[id];
              markGroupConvoMessagesRead(id);
              if (activeConvoId !== id) return;
              const log = document.getElementById('convo-log');
              if (log) { log.innerHTML = convoLogHTML(); log.scrollTop = log.scrollHeight; }
              convoForMeCollect(id, newCount); convoForMeSync();
              loadConvoReactions(id);
            });
            if (meta.otherUserId) refreshConvoAvatarFromProfile(id);
            joinConvoTypingChannel(id);
          }
        }

        function scrollConvoLogToBottom(){
          const log = document.getElementById('convo-log');
          if (!log) return;
          log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
        }

        function initConvoJumpToLatestButton(){
          const log = document.getElementById('convo-log');
          const btn = document.getElementById('convo-jump-latest-btn');
          if (!log || !btn) return;
          const NEAR_BOTTOM_PX = 80;
          const onScroll = () => {
            const distanceFromBottom = log.scrollHeight - log.scrollTop - log.clientHeight;
            btn.classList.toggle('hidden', distanceFromBottom <= NEAR_BOTTOM_PX);
            convoForMeSync();
          };
          log.addEventListener('scroll', onScroll, { passive: true });
          onScroll();
        }

        // ---- Conversation options menu (favorite/mute/block/delete) ----
        // A drop menu under the three dots, on phones and on desktop
        function toggleConvoOptionsMenu(){
          if (sxMenuClose()) return;
          const meta = activeConvoMetaSafe(activeConvoId);
          const group = meta && meta.icon === 'users' && !meta.isMeeting;
          const items = [group ? ['info', 'Collaboration info', () => openConvoProfile()] : ['user', 'Contact details', () => openConvoProfile()]];
          if (group) items.push(['video', 'Call select people', () => groupCallPickPeople()], ['cal', 'Schedule meeting', () => groupScheduleCall()]);
          items.push(['search', 'Search in chat', () => openConvoSearch()], ['trash', 'Clear chat', () => clearConvoChat()], '-');
          const reported = isConvoReported(activeConvoId);
          items.push(['flag', reported ? 'Reported' : 'Report', reported ? null : () => reportConvo(), 'red'], ['block', isConvoBlocked(meta) ? 'Unblock' : 'Block', () => toggleBlockConvoContact(), 'red']);
          sxMenu(document.querySelector('.cv-wa-acts button[title="More"]'), items);
        }


        // ---- Search in chat ----
        let __csHits = [], __csIdx = -1;
        function convoSearchClearMarks(){
          const log = document.getElementById('convo-log'); if (!log) return;
          log.querySelectorAll('mark.csearch-hit').forEach(m => { const t = document.createTextNode(m.textContent); m.replaceWith(t); });
          log.normalize();
          __csHits = []; __csIdx = -1;
        }

        // ---- Collaboration call menu (Voice call / Video call / Select people / Schedule meeting) ----
        function closeGroupCallMenu(){
          const w = document.getElementById('convo-call-menu-wrap'); if (w) w.remove();
        }
        function toggleGroupCallMenu(ev){
          if (ev && ev.stopPropagation) ev.stopPropagation();
          if (document.getElementById('convo-call-menu-wrap')) { closeGroupCallMenu(); return; }
          const head = document.querySelector('.cv-wa-head');
          const top = head ? Math.round(head.getBoundingClientRect().bottom - 6) : 70;
          const svg = p => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
          const row = (icon, label, fn, sep) => `<button type="button" class="cv-cm-row${sep ? ' cv-cm-sep' : ''}" onclick="${fn}"><span class="cv-cm-ic">${icon}</span><span>${label}</span></button>`;
          const wrap = document.createElement('div');
          wrap.id = 'convo-call-menu-wrap';
          wrap.className = 'cv-cm-wrap';
          wrap.onclick = closeGroupCallMenu;
          const _m = (typeof activeConvoMetaSafe === 'function' ? activeConvoMetaSafe(activeConvoId) : (convoMeta[activeConvoId] || {})) || {};
          const isGroup = _m.icon === 'users' && !_m.isMeeting;
          wrap.innerHTML = `<div class="cv-cm" style="top:${top}px;" onclick="event.stopPropagation()">
            ${row(Icon('phoneOutline','w-5 h-5'), 'Voice call', "closeGroupCallMenu();startCall(activeConvoId,'audio')")}
            ${row(Icon('video','w-5 h-5'), 'Video call', "closeGroupCallMenu();startCall(activeConvoId,'video')")}
            ${isGroup ? row(svg('<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><polyline points=\"16 11 18 13 22 9\"/>'), 'Select people', 'groupCallPickPeople()', true) : ''}
            ${isGroup ? row(Icon('calendar','w-5 h-5'), 'Schedule meeting', 'groupScheduleCall()') : ''}
          </div>`;
          document.body.appendChild(wrap);
        }

        // Messages on phones: search and pills hide when scrolling down and come back when scrolling up
        function setupInboxBarsHide(){
          const sc = document.getElementById('screen');
          if (!sc) return;
          sc.classList.remove('inb-hide');
          const measure = () => {
            const a = document.getElementById('inbox-searchbar'), b = document.getElementById('inbox-filterbar');
            const h = (a ? a.getBoundingClientRect().height : 0) + (b ? b.getBoundingClientRect().height : 0);
            if (h) sc.style.setProperty('--inb-hh', Math.ceil(h) + 'px');
          };
          measure(); setTimeout(measure, 300);
          if (sc._inbHideBound) return;
          sc._inbHideBound = true;
          let last = sc.scrollTop, acc = 0;
          sc.addEventListener('scroll', () => {
            if (window.innerWidth >= 1100 || !document.getElementById('inbox-list')) { sc.classList.remove('inb-hide'); last = sc.scrollTop; return; }
            const y = Math.max(0, sc.scrollTop), dy = y - last; last = y;
            if (y <= 10) { sc.classList.remove('inb-hide'); acc = 0; return; }
            acc = (dy > 0) === (acc > 0) ? acc + dy : dy;
            if (acc > 14 && y > 80) { measure(); sc.classList.add('inb-hide'); }
            else if (acc < -10) sc.classList.remove('inb-hide');
          }, { passive: true });
        }

        // Post a line of text into a chat the same way typing it and pressing send would
        // Post a file (call recording, slides) straight into a chat, even while a call covers it
        async function postFileToConvo(convoId, file, text){
          const meta = convoMeta[convoId];
          if (!meta || !file) return false;
          if (!conversationMessages[convoId]) conversationMessages[convoId] = [];
          const message = { from: 'me', text: text || '', attachments: [{ name: file.name, type: file.type, file, size: file.size || 0 }], time: Date.now(), read: false, localId: 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };
          conversationMessages[convoId].push(message);
          try { refreshConvoLogIfOpen(convoId); } catch (e) {}
          try { updateConvoPreview(convoId, text || file.name); } catch (e) {}
          const uploaded = await uploadConvoAttachmentsToStorage([{ file, name: file.name, type: file.type }], convoId);
          if (!uploaded.length) { message.attachments.forEach(a => { a.failed = true; }); message.unsent = true; queueSaveUserState(); try { refreshConvoLogIfOpen(convoId); } catch (e) {} return false; }
          message.attachments = uploaded;
          queueSaveUserState();
          try { refreshConvoLogIfOpen(convoId); } catch (e) {}
          let ok = true;
          if (meta.otherUserId) {
            const id = await sendMessageRemote(convoId, meta.otherUserId, message.text, null, null, uploaded, message.localId);
            if (id) message.id = id; else ok = false;
          } else if (Array.isArray(meta.members)) {
            const rs = await Promise.all(meta.members.filter(m => !m.mine && m.otherUserId).map(m => sendMessageRemote(convoId, m.otherUserId, message.text, null, null, uploaded, message.localId)));
            ok = rs.some(Boolean) || !rs.length;
          }
          try { refreshConvoLogIfOpen(convoId); } catch (e) {}
          return ok ? uploaded[0] : false;
        }

        function postTextToConvo(convoId, text){
          const go = () => {
            const inp = document.getElementById('convo-input');
            if (!inp || activeConvoId !== convoId) return false;
            inp.value = text; sendConvoMessage(); return true;
          };
          if (go()) return;
          try { openConversation(convoId); } catch (e) {}
          setTimeout(go, 400);
        }

        let groupCallSel = new Set();
        function groupCallMembers(){
          const meta = convoMeta[activeConvoId] || {};
          return (meta.members || []).filter(m => m && !m.mine && m.otherUserId);
        }
        function groupCallPickPeople(){
          closeGroupCallMenu();
          if (!groupCallMembers().length) { openAppAlertModal('No one in this collaboration can be called yet.'); return; }
          groupCallSel = new Set();
          const wrap = document.createElement('div');
          wrap.id = 'gc-people-wrap';
          wrap.className = 'gc-wrap';
          wrap.onclick = closeGroupCallPeople;
          document.body.appendChild(wrap);
          groupCallPeopleRender();
        }
        function closeGroupCallPeople(){ const w = document.getElementById('gc-people-wrap'); if (w) w.remove(); }
        function groupCallPeopleRender(){
          const wrap = document.getElementById('gc-people-wrap'); if (!wrap) return;
          const list = groupCallMembers();
          const n = groupCallSel.size;
          // keep the sheet as tall as the person pulled it while ticking names
          const prev = wrap.querySelector('.gc-sheet');
          const keepFull = prev && prev.classList.contains('sheet-full');
          const keepStyle = prev ? prev.getAttribute('style') || '' : '';
          const keepScroll = prev && prev.querySelector('.gc-list') ? prev.querySelector('.gc-list').scrollTop : 0;
          setTimeout(() => { const sh = wrap.querySelector('.gc-sheet'); if (!sh) return; if (keepStyle) sh.setAttribute('style', keepStyle); if (keepFull) sh.classList.add('sheet-full'); const l = sh.querySelector('.gc-list'); if (l) l.scrollTop = keepScroll; }, 0);
          wrap.innerHTML = `<div class="gc-sheet" onclick="event.stopPropagation()">
            <div class="gc-grab"></div>
            <div class="gc-title">Select people</div>
            <div class="gc-sub">${n ? n + ' selected' : 'Only the people you pick will be rung'}</div>
            <div class="gc-list">${list.map((m, i) => `
              <button type="button" class="gc-row" onclick="groupCallToggle(${i})">
                <div class="w-10 h-10 ${m.avatarBg || 'bg-blue-50'} rounded-full flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(m, 'w-4 h-4')}</div>
                <span class="gc-name truncate">${escapeHtml(m.name || 'Member')}</span>
                <span class="gc-check${groupCallSel.has(m.otherUserId) ? ' on' : ''}">${groupCallSel.has(m.otherUserId) ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>' : ''}</span>
              </button>`).join('')}</div>
            <div class="gc-actions">
              <button type="button" class="gc-go sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm" ${n ? '' : 'disabled'} data-why="Pick at least one person to call." onclick="groupCallConfirm('audio')">${Icon('phoneOutline','w-5 h-5')}<span>Voice</span></button>
              <button type="button" class="gc-go sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm" ${n ? '' : 'disabled'} data-why="Pick at least one person to call." onclick="groupCallConfirm('video')">${Icon('video','w-5 h-5')}<span>Video</span></button>
            </div>
          </div>`;
        }
        function groupCallToggle(i){
          const m = groupCallMembers()[i]; if (!m) return;
          if (groupCallSel.has(m.otherUserId)) groupCallSel.delete(m.otherUserId); else groupCallSel.add(m.otherUserId);
          groupCallPeopleRender();
        }
        function groupCallConfirm(type){
          const ids = Array.from(groupCallSel);
          if (!ids.length) return;
          closeGroupCallPeople();
          startCall(activeConvoId, type, false, { ringUserIds: ids });
        }

        // Creates a live meeting and drops its link into the collaboration chat
        async function groupSendCallLink(){
          closeGroupCallMenu();
          const convoId = activeConvoId;
          const meta = convoMeta[convoId] || {};
          const isGroupChat = meta.icon === 'users' && !meta.isMeeting;
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("Couldn't create the call link right now. Check your connection and try again."); return; }
          try {
            const { data, error } = await sb.rpc('create_meeting', {
              p_title: isGroupChat ? ((meta.name || 'Group') + ' call') : 'Call', p_description: null, p_kind: 'live',
              p_starts_at: null, p_duration_min: 60, p_admin_ids: [],
            });
            const created = error ? null : normalizeMeeting(data);
            if (!created) { console.warn('create_meeting failed:', error || data); openAppAlertModal("Couldn't create the call link. Please try again."); return; }
            postTextToConvo(convoId, (isGroupChat ? 'Join our group call: ' : 'Join my call: ') + buildMeetingLink(created.code));
          } catch (e) {
            console.warn('groupSendCallLink threw:', e);
            openAppAlertModal("Couldn't create the call link. Please try again.");
          }
        }

        // Opens the Schedule meeting form with this collaboration's name filled in
        function groupScheduleCall(){
          closeGroupCallMenu();
          if (window.CW && !CW.guard(activeConvoId, 'schedule')) return;
          const meta = convoMeta[activeConvoId] || {};
          meetingKindFromMeetings = false;
          meetingInline = false;
          meetingDraft = { kind: 'scheduled', title: (meta.name || 'Group') + ' call', date: '', time: '', admins: [], search: '', postToConvo: activeConvoId };
          openOverlay('newMeeting');
        }
        function meetingDoneNav(){
          const id = meetingDraft && meetingDraft.postToConvo;
          if (id) { meetingDraft.postToConvo = null; closeOverlay(); try { openConversation(id); } catch (e) {} return; }
          openCreateMenu();
        }
        function meetingSendToGroup(code){
          const id = meetingDraft && meetingDraft.postToConvo;
          const m = meetingCreated;
          if (!id || !m) return;
          const text = 'Group call scheduled for ' + meetingWhenText(m.starts_at) + ': ' + buildMeetingLink(code);
          meetingDraft.postToConvo = null;
          closeOverlay();
          try { openConversation(id); } catch (e) {}
          setTimeout(() => postTextToConvo(id, text), 400);
        }

        // ---- @mentions in collaborations: suggestions while typing + highlighted tags in bubbles ----
        let convoMentionItems = [];
        function closeConvoMentionPop(){ const p = document.getElementById('convo-mention-pop'); if (p) p.remove(); convoMentionItems = []; }
        function convoMentionCheck(el){
          try {
            const meta = convoMeta[activeConvoId];
            if (!meta || meta.isMeeting || meta.self || activeConvoId === 'stittch-tutor' || !el) { closeConvoMentionPop(); return; }
            const caret = el.selectionStart == null ? el.value.length : el.selectionStart;
            const m = /(^|\s)@([^\s@]*)$/.exec(el.value.slice(0, caret));
            if (!m) { closeConvoMentionPop(); return; }
            const q = m[2].toLowerCase();
            const items = [{ label: 'Festus_ai', sub: 'Ask me anything', tus: true }];
            if (meta.icon === 'users') items.push({ label: 'all', sub: 'Notify everyone in this group', all: true });
            if (meta.icon === 'users') (meta.members || []).forEach(mem => { if (mem && !mem.mine && mem.name) items.push({ label: mem.name, mem }); });
            convoMentionItems = items.filter(it => !q || it.label.toLowerCase().indexOf(q) !== -1);
            if (!convoMentionItems.length) { closeConvoMentionPop(); return; }
            let pop = document.getElementById('convo-mention-pop');
            if (!pop) { pop = document.createElement('div'); pop.id = 'convo-mention-pop'; document.body.appendChild(pop); }
            const wrap = document.getElementById('convo-composer-wrap');
            const top = wrap ? wrap.getBoundingClientRect().top : window.innerHeight - 80;
            pop.style.bottom = Math.max(8, Math.round(window.innerHeight - top + 6)) + 'px';
            if (window.innerWidth >= 1100 && wrap) { const r = wrap.getBoundingClientRect(); pop.style.left = Math.round(r.left + 14) + 'px'; pop.style.right = 'auto'; pop.style.width = Math.min(360, Math.round(r.width - 28)) + 'px'; }
            pop.innerHTML = convoMentionItems.map((it, i) => `
              <button type="button" class="cmp-row" onpointerdown="event.preventDefault()" onmousedown="event.preventDefault()" onclick="convoMentionPick(${i})">
                ${it.tus ? (window.TUS ? TUS.face(40) : '') : it.all
                  ? `<div class="cmp-av cmp-all"><span style="display:inline-flex;width:18px;height:18px;color:#fff;">${Icon('users','w-full h-full')}</span></div>`
                  : `<div class="w-10 h-10 ${it.mem.avatarBg || 'bg-blue-50'} rounded-full flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(it.mem, 'w-4 h-4')}</div>`}
                <div class="cmp-t"><div class="cmp-n truncate">${it.all ? '@all' : escapeHtml(it.label)}</div>${it.sub ? `<div class="cmp-s">${escapeHtml(it.sub)}</div>` : ''}</div>
              </button>`).join('');
          } catch (e) { closeConvoMentionPop(); }
        }
        function convoMentionPick(i){
          const it = convoMentionItems[i];
          const el = document.getElementById('convo-input');
          if (!it || !el) { closeConvoMentionPop(); return; }
          const caret = el.selectionStart == null ? el.value.length : el.selectionStart;
          const before = el.value.slice(0, caret);
          const m = /(^|\s)@([^\s@]*)$/.exec(before);
          if (!m) { closeConvoMentionPop(); return; }
          const start = caret - m[2].length - 1;
          const ins = '@' + it.label + ' ';
          el.value = before.slice(0, start) + ins + el.value.slice(caret);
          const pos = start + ins.length;
          try { el.focus(); el.setSelectionRange(pos, pos); } catch (e) {}
          try { autoGrowConvoInput(el); } catch (e) {}
          closeConvoMentionPop();
          if (window.TUS) TUS.sync();
        }
        // Wraps @all / @Member Name in the already-escaped message HTML (text segments only, never inside tags)
        function convoMentionize(html, mine){
          try {
            const meta = convoMeta[activeConvoId];
            const h = String(html == null ? '' : html);
            if (!meta || h.indexOf('@') === -1) return h;
            const names = meta.icon === 'users' ? ['all', 'everyone', 'Festus_ai', 'Festus', 'Logoligi', 'Tus', 'Tutor'] : ['Festus_ai', 'Festus', 'Logoligi', 'Tus'];
            (meta.members || []).forEach(m => { if (m && m.name) names.push(String(m.name)); });
            Object.keys(convoMeta).forEach(k => { const c = convoMeta[k]; if (c && c.icon !== 'users' && c.otherUserId) names.push(c.name, c.username); });   // friends, by name or username
            convoMyNames(null).forEach(n => names.push(n));
            for (let i = names.length - 1; i >= 0; i--) { names[i] = String(names[i] || '').trim().replace(/^@/, ''); if (names[i].length < 2 || names[i] === 'Stittch member') names.splice(i, 1); }
            names.sort((a, b) => b.length - a.length);
            const alt = names.map(n => escapeHtml(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
            const re = new RegExp('(^|[\\s(])@(' + alt + ')(?![\\w])', 'gi');
            return h.split(/(<[^>]*>)/).map(seg => seg.charAt(0) === '<' ? seg : seg.replace(re, (m0, pre, nm) => pre + '<span class="cv-mention' + (mine ? ' mine' : '') + '">@' + nm + '</span>')).join('');
          } catch (e) { return html; }
        }

        function openConvoSearch(){
          const wrap = document.getElementById('convo-log-wrap'); if (!wrap) return;
          let bar = document.getElementById('convo-search-bar');
          if (!bar) {
            bar = document.createElement('div');
            bar.id = 'convo-search-bar';
            const sv = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
            bar.innerHTML = `<button onclick="closeConvoSearch()" title="Back" aria-label="Back" class="csb-b csb-back no-circ">${sv('<path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4"/>')}</button>
              <input id="convo-search-input" type="text" placeholder="Search…" autocomplete="off" oninput="convoSearchRun(this.value)" onkeydown="if(event.key==='Enter'){convoSearchStep(event.shiftKey?-1:1)}else if(event.key==='Escape'){closeConvoSearch()}">
              <span id="convo-search-count" class="csb-count"></span>
              <button onclick="convoSearchStep(-1)" title="Previous" aria-label="Previous match" class="csb-b">${sv('<path d="M6 15l6-6 6 6"/>')}</button>
              <button onclick="convoSearchStep(1)" title="Next" aria-label="Next match" class="csb-b">${sv('<path d="M6 9l6 6 6-6"/>')}</button>`;
            wrap.appendChild(bar);
          }
          bar.style.display = 'flex';
          const inp = document.getElementById('convo-search-input'); if (inp) { inp.focus(); inp.select(); }
        }
        function closeConvoSearch(){
          convoSearchClearMarks();
          const bar = document.getElementById('convo-search-bar'); if (bar) bar.remove();
        }
        function convoSearchRun(q){
          convoSearchClearMarks();
          const cnt = document.getElementById('convo-search-count');
          q = String(q || '').trim().toLowerCase();
          const log = document.getElementById('convo-log');
          if (!q || !log) { if (cnt) cnt.textContent = ''; return; }
          const walker = document.createTreeWalker(log, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeValue && n.nodeValue.toLowerCase().includes(q) && !/^(SCRIPT|STYLE|BUTTON)$/.test(n.parentNode.nodeName)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
          const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
          nodes.forEach(n => {
            const txt = n.nodeValue, low = txt.toLowerCase(), frag = document.createDocumentFragment();
            let i = 0, at;
            while ((at = low.indexOf(q, i)) !== -1) {
              if (at > i) frag.appendChild(document.createTextNode(txt.slice(i, at)));
              const m = document.createElement('mark'); m.className = 'csearch-hit'; m.textContent = txt.slice(at, at + q.length); frag.appendChild(m);
              i = at + q.length;
            }
            if (i < txt.length) frag.appendChild(document.createTextNode(txt.slice(i)));
            n.replaceWith(frag);
          });
          __csHits = Array.from(log.querySelectorAll('mark.csearch-hit'));
          __csIdx = __csHits.length ? __csHits.length - 1 : -1;
          convoSearchShow();
        }
        function convoSearchStep(d){
          if (!__csHits.length) return;
          __csIdx = (__csIdx + d + __csHits.length) % __csHits.length;
          convoSearchShow();
        }
        function convoSearchShow(){
          const cnt = document.getElementById('convo-search-count');
          __csHits.forEach((m, i) => m.classList.toggle('on', i === __csIdx));
          if (cnt) cnt.textContent = __csHits.length ? ((__csIdx + 1) + ' of ' + __csHits.length) : 'No results';
          const m = __csHits[__csIdx]; if (m && m.scrollIntoView) m.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }

        function closeConvoOptionsMenuThen(fn){
          const menu = document.getElementById('convo-options-menu');
          const backdrop = document.getElementById('convo-options-menu-backdrop');
          if (menu) menu.classList.add('hidden');
          if (backdrop) backdrop.classList.add('hidden');
          const log = document.getElementById('convo-log');
          if (log && log._convoOptionsScrollCloser) {
            log.removeEventListener('scroll', log._convoOptionsScrollCloser);
            log._convoOptionsScrollCloser = null;
          }
          if (fn) fn();
        }

        let favoriteConvos = new Set();
        let mutedConvoNotifs = new Set();

        function isConvoFavorite(id){ return favoriteConvos.has(id); }
        function isConvoNotifEnabled(id){ return !mutedConvoNotifs.has(id); }

        function toggleFavoriteConvo(){
          if (window.haptic) window.haptic(8);
          if (!activeConvoId) return;
          if (favoriteConvos.has(activeConvoId)) favoriteConvos.delete(activeConvoId);
          else favoriteConvos.add(activeConvoId);
          queueSaveUserState();
          renderConvoProfile();
        }

        function toggleConvoNotifPref(){
          if (window.haptic) window.haptic(8);
          if (!activeConvoId) return;
          if (mutedConvoNotifs.has(activeConvoId)) mutedConvoNotifs.delete(activeConvoId);
          else mutedConvoNotifs.add(activeConvoId);
          queueSaveUserState();
          renderConvoProfile();
        }

        function toggleBlockFromConvoProfile(){
          const meta = convoMeta[activeConvoId];
          if (!meta) return;
          if (isConvoBlocked(meta)) unblockAccount(meta.name);
          else blockAccount(meta.name, meta.icon, meta.avatarBg, meta.photo, meta.otherUserId);
          renderConvoProfile();
          try {
            const sh = document.getElementById('app-shell');
            if (sh && sh.classList.contains('messaging-split') && !collabProfileOverlayOpen) { const ov = document.getElementById('overlay'); if (ov) { ov.innerHTML = conversationHTML(); initConvoJumpToLatestButton(); } }
          } catch (e) {}
        }

        function performDeleteConvoChat(id){
          if (!id) return;
          if (window.CL) CL.hide(id);
          [primaryConvos, requestConvos, collabConvos].forEach(arr => {
            const idx = arr.findIndex(c => c.id === id);
            if (idx !== -1) arr.splice(idx, 1);
          });
          delete conversationMessages[id];
          if (activeConvoId === id) activeConvoId = null;
          closeOverlay();
          renderInboxTab();
        }

        async function deleteConvoMessagesRemote(id){
          const sb = getSupabaseClient();
          if (!sb || !id) return false;
          try {
            // Only removes rows this user sent (DB policy); mirrors per-message delete.
            const { error } = await sb.from(MESSAGES_TABLE).delete().eq('convo_id', id);
            if (error) { console.warn('Deleting chat messages did not sync:', error); return false; }
            return true;
          } catch (e) { return false; }
        }

        function deleteConvoChat(){
          if (!activeConvoId) return;
          const id = activeConvoId;
          const meta = convoMeta[id];
          openAppConfirmModal(`Delete chat with ${meta ? meta.name : 'this contact'}?`, "This can't be undone.", 'Delete', function(){
            performDeleteConvoChat(id);
            deleteConvoMessagesRemote(id);
          });
        }

        function collectConvoMedia(id){
          const msgs = conversationMessages[id] || [];
          const images = [], docs = [], links = [];
          const urlRe = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
          msgs.forEach(m => {
            (m.attachments || []).forEach(f => {
              if (f.type && f.type.startsWith('stitch/')) return;   // shared posts, glimpses and challenges are not files
              const item = Object.assign({}, f, { _t: m.time || 0 });
              if (f.type && (f.type.startsWith('image/') || f.type.startsWith('video/'))) images.push(item);
              else docs.push(item);
            });
            if (m.text) {
              const found = m.text.match(urlRe);
              if (found) found.forEach(u => links.push(Object.assign(new String(u), { _t: m.time || 0 })));
            }
          });
          return { images, docs, links };
        }

        // Back from the shared-media page: beside the chat list (desktop) it returns to the chat, otherwise to the contact page
        function convoMediaBack(){
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact') { closeConvoProfile(); return; }
          openConvoProfile();
        }
        function openConvoMediaLinksDocs(){
          window.__cmTab = 'media';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = convoMediaLinksDocsHTML();
        }

        window.__cmTab = window.__cmTab || 'media';
        function setConvoMediaTab(t){
          window.__cmTab = t;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = convoMediaLinksDocsHTML();
        }

        function convoMediaLinksDocsHTML(){
          const meta = activeConvoMetaSafe(activeConvoId);
          const { images, docs, links } = collectConvoMedia(activeConvoId);
          const tab = window.__cmTab || 'media';
          const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
          const groupLabel = t => {
            if (!t) return 'Earlier';
            const d = new Date(t), now = new Date();
            if (now - d < 7 * 864e5) return 'Recent';
            return MONTHS[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '');
          };
          // newest first, grouped by month under small headers
          const grouped = (items, renderGroup) => {
            const sorted = items.slice().sort((x, y) => (y._t || 0) - (x._t || 0));
            const order = [], map = {};
            sorted.forEach(it => { const k = groupLabel(it._t); if (!map[k]) { map[k] = []; order.push(k); } map[k].push(it); });
            return order.map(k => `<div class="cm-group"><div class="cm-head">${escapeHtml(k)}</div>${renderGroup(map[k])}</div>`).join('');
          };
          const empty = txt => `<div class="text-sm text-gray-400" style="padding:28px 20px;text-align:center;">${txt}</div>`;
          const fileExt = n => { const m = /\.([a-z0-9]{1,5})$/i.exec(n || ''); return m ? m[1].toUpperCase() : 'FILE'; };
          const dateShort = t => t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' }) : '';
          const hostOf = u => { try { return new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

          let body = '';
          if (tab === 'media') {
            window.__cmGallery = images.filter(f => !(f.type && f.type.startsWith('video/'))).slice().sort((x, y) => (y._t || 0) - (x._t || 0)).map(f => f.url || f.dataUrl || '').filter(Boolean);
            body = images.length ? grouped(images, list => `<div class="cm-grid">${list.map(f => {
              const u = f.url || f.dataUrl || '';
              const isVid = f.type && f.type.startsWith('video/');
              const open = isVid ? `openExternalUrl('${encUriArg(u)}')` : `openConvoImageViewer('${encUriArg(u)}')`;
              return `<button type="button" onclick="${isVid ? `openExternalUrl(decodeURIComponent('${encUriArg(u)}'))` : open}" class="cm-cell cp-press">
                ${isVid ? `<video src="${escapeHtml(chatMediaSrc(u))}#t=0.1" preload="metadata" muted playsinline></video><span class="cm-play">${Icon('play','w-4 h-4')}</span>` : `<img src="${escapeHtml(chatMediaSrc(u))}" alt="" loading="lazy">`}
              </button>`;
            }).join('')}</div>`) : empty('No photos or videos shared yet.');
          } else if (tab === 'docs') {
            body = docs.length ? grouped(docs, list => list.map(f => {
              const n = f.name || 'Untitled file';
              const u = f.url || f.dataUrl || '';
              return `<button type="button" onclick="convoDownloadDocument('${encUriArg(u)}','${encUriArg(n)}')" class="cm-row cp-press">
                <div class="cm-badge">${escapeHtml(fileExt(n))}</div>
                <div class="flex-1 min-w-0"><div class="cm-title truncate">${escapeHtml(n)}</div><div class="cm-sub">${escapeHtml(fileExt(n))} file</div></div>
                <div class="cm-date">${escapeHtml(dateShort(f._t))}</div>
              </button>`;
            }).join('')) : empty(`No documents shared with ${escapeHtml(meta.name)} yet.`);
          } else {
            body = links.length ? grouped(links, list => list.map(l => {
              const u = String(l);
              return `<button type="button" onclick="openExternalUrl(decodeURIComponent('${encUriArg(/^https?:/i.test(u) ? u : 'https://' + u)}'))" class="cm-row cp-press">
                <div class="flex-1 min-w-0"><div class="cm-title truncate">${escapeHtml(hostOf(u) || u)}</div><div class="cm-sub truncate" style="color:${ROYAL};">${escapeHtml(u)}</div></div>
                <div class="cm-date">${escapeHtml(dateShort(l._t))}</div>
              </button>`;
            }).join('')) : empty(`No links shared with ${escapeHtml(meta.name)} yet.`);
          }
          const tabBtn = (id, label, n) => `<button type="button" onclick="setConvoMediaTab('${id}')" ${tab === id ? 'data-pill-active="1"' : ''} class="filter-pill flex-shrink-0 ${tab === id ? 'on' : ''}">${label}${n ? `<span class="rounded-full ${tab === id ? 'bg-white text-[#4169e1]' : 'bg-gray-200 text-gray-600'} text-[9px] flex items-center justify-center" style="min-width:1rem;height:1rem;padding:0 0.25rem;">${n}</span>` : ''}</button>`;
          return `
            <style>
              .cm-tabs{position:sticky;top:0;z-index:2;}
              .cm-head{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#9ca3af;padding:18px 20px 8px;}
              .cm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;}
              .cm-cell{position:relative;aspect-ratio:1;overflow:hidden;background:#e5e7eb;display:block;}
              .cm-cell img,.cm-cell video{width:100%;height:100%;object-fit:cover;display:block;}
              .cm-play{position:absolute;left:6px;bottom:6px;width:24px;height:24px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;justify-content:center;}
              .cm-row{width:100%;display:flex;align-items:center;gap:14px;padding:12px 20px;text-align:left;}
              .cm-badge{width:42px;height:48px;border-radius:8px;background:#fee2e2;color:#dc2626;font-size:10px;font-weight:800;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px;flex-shrink:0;}
              .cm-title{font-size:15px;font-weight:600;color:#111827;}
              .cm-sub{font-size:12px;color:#9ca3af;margin-top:2px;}
              .cm-date{font-size:12px;color:#9ca3af;flex-shrink:0;}
              body.dark-mode .cm-title{color:#f3f4f6;} body.dark-mode .cm-cell{background:#222;} body.dark-mode .cm-badge{background:rgba(220,38,38,.2);}
            </style>
            <div class="flex-1 overflow-y-auto pb-8" style="-webkit-overflow-scrolling:touch;overscroll-behavior:contain;">
              <div class="flex items-center gap-4 px-5" style="padding-top:var(--top-safe-pad);padding-bottom:10px;">
                <button onclick="convoMediaBack()" class="cp-press">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="font-semibold text-lg font-display truncate grad-text">${escapeHtml(meta.name || 'Conversation')}</div>
              </div>
              <div class="cm-tabs flex gap-2 px-5 py-2 overflow-x-auto">${tabBtn('media','Media',images.length)}${tabBtn('docs','Docs',docs.length)}${tabBtn('links','Links',links.length)}</div>
              ${body}
            </div>`;
        }

        // ---- Conversation profile screen (shared media, report) ----
        function convoProfileRow(icon, iconBg, iconColor, label, sub, onclick, danger){
          return `
            <button onclick="${onclick}" class="w-full flex items-center gap-3 py-3 text-left cp-press">
              <div class="w-11 h-11 flex items-center justify-center ${iconColor} flex-shrink-0">${Icon(icon,'w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] font-semibold ${danger ? 'text-red-500' : 'text-gray-900'}">${label}</div>
                ${sub ? `<div class="text-xs text-gray-400 mt-0.5">${sub}</div>` : ''}
              </div>
              ${danger ? '' : RowArrow('w-4 h-4 text-gray-300 flex-shrink-0')}
            </button>`;
        }

        // Full name, username, bio and links of the other person, like on their profile.
        function ensureConvoContactDetails(){
          const meta = convoMeta[activeConvoId];
          if (!meta || !meta.otherUserId || meta.icon === 'users') return;
          const uid = meta.otherUserId;
          const cached = personProfileCache[uid];
          if (cached && cached.details && (Date.now() - cached.ts) < PERSON_PROFILE_CACHE_MS) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          sb.from(PUBLIC_PROFILES_TABLE).select('*').eq('user_id', uid).maybeSingle().then(({ data }) => {
            if (!data) return;
            const prev = personProfileCache[uid];
            const details = Object.assign({}, prev && prev.details, {
              name: data.name || data.username || meta.name,
              username: data.username || '',
              pronouns: data.pronouns || '',
              bio: data.bio || '',
              photo: data.photo || (prev && prev.details && prev.details.photo) || meta.photo || null,
              links: Array.isArray(data.links) ? data.links : []
            });
            personProfileCache[uid] = { ts: Date.now(), network: prev ? prev.network : undefined, details };
            if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact' && activeConvoId && convoMeta[activeConvoId] && convoMeta[activeConvoId].otherUserId === uid) renderRightPanelBody();
            const m2 = convoMeta[activeConvoId];
            const sc = document.getElementById('convo-profile-scroll');
            if (collabProfileOverlayOpen && sc && m2 && m2.otherUserId === uid) {
              const ov = document.getElementById('overlay'), top = sc.scrollTop;
              window.__cpNoRise = true;
              if (ov) ov.innerHTML = convoProfileHTML();
              const n = document.getElementById('convo-profile-scroll'); if (n) n.scrollTop = top;
            }
          }).catch(() => {});
        }

        function openConvoProfile(){
          // Desktop split view: the contact details live in the right panel, so just show it (never replace the chat)
          try {
            const sh = document.getElementById('app-shell');
            if (window.innerWidth >= 1100 && sh && sh.classList.contains('messaging-split') && typeof openContactPanel === 'function') {
              const meta = activeConvoMetaSafe(activeConvoId);
              if (meta) {   // people and groups both open in the side panel
                // Tapping the contact again closes the panel
                if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact' && sh.classList.contains('right-panel-open') && !sh.classList.contains('rp-collapsed') && window.__cpOpenedByTap) {
                  window.__cpOpenedByTap = false;
                  closeContactPanel();
                  return;
                }
                window.__cpOpenedByTap = true;
                sh.classList.remove('rp-collapsed');
                openContactPanel();
                return;
              }
            }
          } catch (e) {}
          collabProfileOverlayOpen = true;
          window.__cpNoRise = false;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = convoProfileHTML();
          ensureConvoContactDetails();
        }

        function renderConvoProfile(){
          // Re-drawing the page (e.g. after a toggle) must not throw the person back to the top:
          // keep the scroll position and skip the slide-in animation when the page is already open
          const sc = document.getElementById('convo-profile-scroll');
          const panelBody = document.getElementById('desktop-right-panel-body');
          const top = sc ? sc.scrollTop : 0, panelTop = panelBody ? panelBody.scrollTop : 0;
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact') {
            if (sc) window.__cpNoRise = true;
            renderRightPanelBody();
            const pb = document.getElementById('desktop-right-panel-body'); if (pb) pb.scrollTop = panelTop;
            const n2 = document.getElementById('convo-profile-scroll'); if (n2) n2.scrollTop = top;
            return;
          }
          collabProfileOverlayOpen = true;
          if (sc) window.__cpNoRise = true;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = convoProfileHTML();
          const n = document.getElementById('convo-profile-scroll'); if (n) n.scrollTop = top;
          ensureConvoContactDetails();
        }

        function closeConvoProfile(){
          collabMembersOverlayOpen = false;
          collabProfileOverlayOpen = false;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = conversationHTML();
          requestAnimationFrame(() => {
            const log = document.getElementById('convo-log');
            if (log) log.scrollTop = log.scrollHeight;
          });
          initConvoJumpToLatestButton();
        }

        // Info pages (a person, a collaboration, Festus): the pin at the top right keeps the chat at the top of Messages. One tap, nothing opens
        const CP_PIN = '<path d="M12 17v5"/><path d="M9 10.800a2 2 0 0 1-1.100 1.800l-1.800.9A2 2 0 0 0 5 15.200V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.100-1.800l-1.800-.9A2 2 0 0 1 15 10.800V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>';
        function cpPinBtn(id, cls){
          const c = chatRowOf(id); if (!c) return '';
          const on = !!c.pinned, t = on ? 'Unpin this chat' : 'Pin this chat';
          return `<button type="button" onclick="cpTogglePin('${escapeForJsAttr(id)}')" title="${t}" aria-label="${t}" aria-pressed="${on}" class="cp-pin ${cls || ''}${on ? ' on' : ''}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CP_PIN}</svg></button>`;
        }
        function cpTogglePin(id){
          const c = chatRowOf(id); if (!c) return;
          const on = !c.pinned;
          if (window.CL && CL.row(id)) CL.pin(id, on);
          else { c.pinned = on; [primaryConvos, requestConvos, collabConvos].forEach(l => l.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))); }
          queueSaveUserState();
          document.querySelectorAll('.cp-pin').forEach(b => { const t = on ? 'Unpin this chat' : 'Pin this chat'; b.classList.toggle('on', on); b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(on)); });
          if (typeof currentTab !== 'undefined' && currentTab === 3) { const l = document.getElementById('inbox-list'); if (l && !inboxSearchActive) l.innerHTML = inboxContent(); }
          if (typeof pushInAppNotification === 'function') pushInAppNotification(on ? 'Pinned' : 'Unpinned', on ? 'This chat stays at the top of Messages.' : 'This chat is back in its usual place.');
        }

        function convoProfileHTML(embed){
          const meta = activeConvoMetaSafe(activeConvoId);
          const isGroup = meta.icon === 'users';
          const blocked = isConvoBlocked(meta);
          const favorited = isConvoFavorite(activeConvoId);
          const notifOn = isConvoNotifEnabled(activeConvoId);
          const { images, docs, links } = collectConvoMedia(activeConvoId);
          const mediaCount = images.length + docs.length + links.length;
          const mediaThumbs = images.slice(-4).reverse();
          // only collaborations this person is actually in (not every collaboration of mine)
          const sharedCollabs = isGroup ? [] : (collabConvos || []).filter(c => {
            const cm = convoMeta[c.id];
            if (!cm || cm.parentId || !meta.otherUserId) return false;
            return (cm.members || []).some(m => m.otherUserId === meta.otherUserId && !m.mine);
          });
          const pdCached = (!isGroup && meta.otherUserId && typeof personProfileCache !== 'undefined') ? personProfileCache[meta.otherUserId] : null;
          const pd = pdCached && pdCached.details ? pdCached.details : null;
          const cid = escapeForJsAttr(activeConvoId);
          const acts = isGroup
            ? [['video','Call',`startCall('${cid}','video')`],['people','Invite','shareCollabInviteLink()'],['search','Search','cpOpenSearch()']]
            : [...(embed ? [] : [['comment','Message','closeConvoProfile()']]), ['phone','Call',`startCall('${cid}','audio')`],['search','Search','cpOpenSearch()']];
          const memList = isGroup && typeof orderedCollabMembers === 'function' ? orderedCollabMembers(meta.members || []) : (meta.members || []);
          const canAdd = isGroup && (window.CW ? CW.allows(activeConvoId, 'add') : ((isMe(meta.createdBy) || meta.createdBy === 'me') || !!meta.membersCanAdd));
          const stats = isGroup
            ? [[memList.length, 'Members', 'openCollabMembers()'], [images.length, 'Media', 'openConvoMediaLinksDocs()'], [docs.length, 'Docs', 'openConvoMediaLinksDocs()']]
            : [[images.length, 'Media', 'openConvoMediaLinksDocs()'], [links.length, 'Links', 'openConvoMediaLinksDocs()'], [docs.length, 'Docs', 'openConvoMediaLinksDocs()']];
          return `
            <style>
              .cp-rise{animation:cpRise .5s cubic-bezier(.22,1,.36,1) both;}
              @keyframes cpRise{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:none;}}
              .cp-act{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px 10px;border-radius:18px;background:#fff;border:1px solid rgba(10,37,64,.08);}
              .cp-act span.l{font-size:12px;font-weight:600;color:#374151;}
              body.dark-mode .cp-act{background:#1e1e1e;border-color:rgba(255,255,255,.08);}
              body.dark-mode .cp-act span.l{color:#e5e7eb;}
              .cp-card{background:#fff;border:1px solid rgba(10,37,64,.08);border-radius:20px;}
              .cp-chip{font-size:11px;font-weight:600;color:#4b5563;background:#f3f4f6;border-radius:999px;padding:4px 10px;}
              .cp-pill{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:8px;height:46px;border-radius:999px;background:#f3f4f6;color:#374151;font-size:14px;font-weight:600;border:1.5px solid transparent;}
              .cp-pill.on{background:rgba(30,144,255,.1);color:#1e90ff;border-color:#1e90ff;}
              body.dark-mode .cp-card{background:#1e1e1e;border-color:rgba(255,255,255,.08);}
              body.dark-mode .cp-pill{background:#2a2a2a;color:#e5e7eb;} body.dark-mode .cp-pill.on{background:rgba(30,144,255,.18);color:#5cb0ff;}
              body.dark-mode .cp-chip{background:#2a2a2a;color:#d1d5db;}
              @media (prefers-reduced-motion: reduce){.cp-rise{animation:none;}}
            </style>
            <div id="convo-profile-scroll" ${embed ? '' : 'onscroll="mgCpHeadScroll(this)"'} class="mg-cp ${embed ? '' : 'flex-1 overflow-y-auto'}" style="-webkit-overflow-scrolling:touch;overscroll-behavior:contain;">
              ${embed ? '' : `<div class="mg-cphead"><button onclick="closeConvoProfile()" aria-label="Back" class="mg-rb cp-press">${IconBold('back','w-5 h-5')}</button><div class="mg-cpttl">${isGroup ? 'Collaboration info' : 'Contact info'}</div>${cpPinBtn(activeConvoId, 'cp-press') || '<span style="width:40px;flex-shrink:0"></span>'}${isGroup ? '' : `<button onclick="toggleCpMenu(event)" aria-label="More" class="mg-rb mg-rb-flat cp-press">${cpDotsIcon()}</button>`}</div><div class="cp-dcrumb"><div class="cp-crumb"><button type="button" onclick="closeConvoProfile()">${escapeHtml(meta.name || 'Messaging')}</button><i>|</i><b>${isGroup ? 'Collaboration info' : 'Contact info'}</b></div>${isGroup ? '' : `<button onclick="toggleCpMenu(event)" aria-label="More" class="mg-rb mg-rb-flat cp-press">${cpDotsIcon()}</button>`}</div>`}
              <div class="p-5 ${window.__cpNoRise ? '' : 'cp-rise'}" style="padding-top:8px;${embed ? 'position:relative;' : ''}">
                ${(embed && !isGroup) ? `<button onclick="toggleCpMenu(event, true)" aria-label="More" class="cp-float-more cp-press" style="top:12px;right:12px;">${cpDotsIcon()}</button>` : ''}
                <div class="flex items-center gap-5 mb-4">
                  <div class="relative flex-shrink-0">
                    <div class="mg-av w-20 h-20 rounded-full flex items-center justify-center overflow-hidden cp-press" onclick="${isGroup ? 'triggerCollabPhotoUpload()' : `openPersonProfileForConvo('${activeConvoId}')`}" style="cursor:pointer;">${avatarInnerHTML(pd && pd.photo ? Object.assign({}, meta, { photo: pd.photo }) : meta,'w-9 h-9')}</div>
                    ${isGroup ? `<button onclick="triggerCollabPhotoUpload()" class="absolute w-7 h-7 rounded-full flex items-center justify-center" style="right:-2px;bottom:-2px;background:${ROYAL};color:white;border:2px solid #fff;" title="Change photo">${Icon('camera','w-3.5 h-3.5')}</button>` : ''}
                  </div>
                  <div class="flex-1 min-w-0">
                    ${isGroup ? `
                      <button onclick="renameCollaboration()" class="flex items-center gap-1.5 max-w-full text-left" title="Rename collaboration">
                        <span class="font-bold text-base truncate">${escapeHtml(convoDisplayName(meta))}</span>
                        ${Icon('edit','w-4 h-4 text-gray-400 flex-shrink-0')}
                      </button>
                    ` : `<div class="font-bold text-base">${escapeHtml((pd && pd.name) || convoDisplayName(meta))}${chatVerifiedBadge(meta)}${pd && pd.pronouns ? ` <span class="font-normal text-gray-400">${escapeHtml(pd.pronouns)}</span>` : ''}</div>`}
                    ${!isGroup && pd && pd.username && pd.username !== ((pd && pd.name) || '') ? `<div class="text-sm text-gray-500" style="margin-top:2px;">@${escapeHtml(String(pd.username).replace(/^@/, ''))}</div>` : ''}
                    ${isGroup ? `
                      <button onclick="editCollabDescription()" class="cp-desc flex items-start gap-1.5 max-w-full text-left" title="Edit description" style="margin-top:6px;">
                        <span class="text-sm ${meta.description ? 'text-gray-600' : 'text-gray-400'}" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap;">${meta.description ? escapeHtml(meta.description) : 'Add a description'}</span>
                        ${Icon('edit','w-3.5 h-3.5 text-gray-400 flex-shrink-0')}
                      </button>` : `<div id="convo-profile-status" class="text-xs text-gray-400" style="margin-top:4px;">${escapeHtml(convoLastSeenText(meta))}</div>`}
                  </div>
                </div>
                ${isGroup ? `<div class="mb-4"></div>` : `
                  ${pd && pd.bio ? `<div class="text-sm text-gray-600 mb-4" style="white-space:pre-wrap;">${escapeHtml(pd.bio)}</div>` : ''}
                  ${pd && typeof profileLinksHTML === 'function' ? profileLinksHTML(pd.links) : ''}
                `}
              </div>
              <div class="px-5" style="padding-bottom:calc(140px + env(safe-area-inset-bottom, 0px));">
                <div class="mg-acts" style="grid-template-columns:repeat(${acts.length},1fr);">
                  ${acts.map(a => `<button onclick="${a[2]}" class="mg-act cp-press">${cpIcon(a[0])}<span>${a[1]}</span></button>`).join('')}
                </div>
                <div class="mg-stats">
                  ${stats.map(x => `<button onclick="${x[2]}" class="mg-st cp-press"><b>${x[0]}</b><span>${x[1]}</span></button>`).join('')}
                </div>

                ${isGroup && window.CW ? CW.infoRowsHTML(activeConvoId) : ''}
                ${isGroup ? `
                <div class="mg-sec"><span>Members</span>${avStackHTML(memList)}${canAdd ? `<button onclick="openAddCollabMembers()" class="mg-lnk">Add</button>` : ''}</div>
                <div class="mg-mems">
                  ${memList.slice(0, 4).map(m => `
                    <div class="mg-mem"${memberTapAttr(m)}>
                      <div class="av-w${avOnCls(m)}"><div class="mg-av w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">${avatarInnerHTML(m,'w-5 h-5')}</div></div>
                      <div class="mg-mtx"><span class="truncate">${escapeHtml(m.name || 'Member')}${m.mine ? ' (You)' : ''}</span>${(m.role === 'admin' || (meta.createdBy && (m.otherUserId === meta.createdBy || (m.mine && (isMe(meta.createdBy) || meta.createdBy === 'me'))))) ? '<em class="mg-chip">Admin</em>' : ''}</div>
                    </div>`).join('')}
                </div>
                ${memList.length > 4 || memList.length === 0 ? `<button onclick="openCollabMembers()" class="mg-lnk" style="margin-top:8px;">${memList.length ? 'See all ' + memList.length : 'See members'}</button>` : ''}
                ` : ''}

                ${isGroup && window.CW ? CW.adminRowsHTML(activeConvoId) : ''}
                <div class="mg-sec"><span>Chat</span></div>
                <div class="flat-list cp-list mg-rows">
                  ${!isGroup && pd && pd.username ? cpRow('share','Share contact', '', 'cpShareContact()') : ''}
                  ${isGroup ? cpRow('shareNet','Share invite link', '', 'shareCollabInviteLink()') : ''}
                  ${cpToggleRow('bell','Notifications', notifOn, 'toggleConvoNotifPref()')}
                  ${cpToggleRow('heart','Favourite', favorited, 'toggleFavoriteConvo()')}
                </div>

                ${!isGroup ? `
                <div class="mg-sec"><span>Collaborations</span></div>
                <div class="flat-list cp-list mg-rows">
                  ${sharedCollabs.map(c => `
                    <button onclick="closeOverlay(); openConversation('${escapeForJsAttr(c.id)}')" class="cp-row cp-press w-full flex items-center text-left" style="gap:14px;padding:13px 0;">
                      <span class="cp-ico flex items-center justify-center flex-shrink-0" style="width:24px;">${cpIcon('users')}</span>
                      <span class="cp-lbl flex-1 min-w-0 truncate" style="font-size:15px;font-weight:500;">${escapeHtml(c.name)}</span>
                      ${RowArrow('w-4 h-4 text-gray-300 flex-shrink-0')}
                    </button>`).join('')}
                  ${cpRow('plus','Start a collaboration with ' + escapeHtml(String(meta.name || '').split(' ')[0] || 'them'), '', 'cpCreateCollabWith()')}
                </div>` : ''}

                <div class="mg-sec"><span>${isGroup ? 'Group' : 'Privacy'}</span></div>
                <div class="flat-list cp-list mg-rows cp-danger">
                  ${isGroup ? `
                    ${cpRow('logout','Leave collaboration', '', 'leaveCollaboration()', true)}
                    ${(isMe(meta.createdBy) || meta.createdBy === 'me') ? cpRow('trash','Delete collaboration', '', 'deleteCollaboration()', true) : ''}
                  ` : `
                    ${cpRow('ban', blocked ? 'Unblock ' + escapeHtml(meta.name) : 'Block ' + escapeHtml(meta.name), '', 'toggleBlockFromConvoProfile()', true)}
                    ${cpRow('flag', 'Report ' + escapeHtml(meta.name), '', 'reportConvo()', true)}
                  `}
                </div>
              </div>
            </div>`;
        }

        // Contact info / Group info: the header slides away while scrolling down and comes back when scrolling up
        function mgCpHeadScroll(el){
          const h = el && el.querySelector('.mg-cphead'); if (!h) return;
          const y = el.scrollTop, last = el.__mgLastY || 0;
          if (y > last + 6 && y > 60) h.classList.add('mg-hide');
          else if (y < last - 6 || y <= 60) h.classList.remove('mg-hide');
          if (Math.abs(y - last) > 6 || y <= 60) el.__mgLastY = y;
        }
        window.mgCpHeadScroll = mgCpHeadScroll;
        // ---- Contact info: floating Telegram-style menu (Message, Mute, Call, Video, Search) ----
        function cpDotsIcon(){ return '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.35" fill="currentColor" stroke="none"/></svg>'; }
        function closeCpMenu(){ const m = document.getElementById('cp-menu-layer'); if (m) m.remove(); }
        function cpMenuDo(fn){ closeCpMenu(); try { fn(); } catch (e) {} }
        function toggleCpMenu(ev, embed){
          if (document.getElementById('cp-menu-layer')) { closeCpMenu(); return; }
          const meta = activeConvoMetaSafe(activeConvoId);
          const isGroup = meta && meta.icon === 'users';
          const notifOn = isConvoNotifEnabled(activeConvoId);
          const id = activeConvoId;
          const items = [];
          if (!embed) items.push(['comment', 'Message', () => closeConvoProfile()]);
          items.push([notifOn ? 'bell' : 'bellOff', notifOn ? 'Mute' : 'Unmute', () => toggleConvoNotifPref()]);
          if (isGroup) {
            items.push(['people', 'Members', () => openCollabMembers()]);
            items.push(['people', 'Invite', () => shareCollabInviteLink()]);
          } else {
            items.push(['phone', 'Call', () => startCall(id, 'audio')]);
          }
          items.push(['search', 'Search', () => cpOpenSearch()]);
          if (!isGroup) {
            items.push(['eraser', 'Clear chat', () => clearConvoChatConfirm()]);
            items.push(['trash', 'Delete chat', () => deleteConvoChat()]);
          }
          window.__cpMenuActions = items.map(it => it[2]);
          const btn = ev && ev.currentTarget;
          const r = btn ? btn.getBoundingClientRect() : { bottom: 56, right: window.innerWidth - 14 };
          const layer = document.createElement('div');
          layer.id = 'cp-menu-layer';
          layer.setAttribute('onclick', 'closeCpMenu()');
          layer.innerHTML = `<div class="cp-menu" role="menu" onclick="event.stopPropagation()" style="top:${Math.round(r.bottom + 8)}px;right:${Math.max(10, Math.round(window.innerWidth - r.right))}px;">${items.map((it, i) => `<button type="button" role="menuitem" class="cp-menu-item${(it[0] === 'trash' || it[0] === 'eraser') ? ' cp-menu-del' : ''}" onclick="cpMenuDo(window.__cpMenuActions[${i}])">${cpIcon(it[0])}<span>${it[1]}</span></button>`).join('')}</div>`;
          // Swiping/scrolling anywhere outside the menu closes it too (not only a tap)
          const cpMenuEl = layer.firstElementChild;
          let cpSwX = 0, cpSwY = 0, cpSwOut = false;
          layer.addEventListener('touchstart', e => { const t = e.touches[0]; cpSwX = t.clientX; cpSwY = t.clientY; cpSwOut = !(cpMenuEl && cpMenuEl.contains(e.target)); }, { passive: true });
          layer.addEventListener('touchmove', e => { if (!cpSwOut) return; const t = e.touches[0]; if (Math.abs(t.clientX - cpSwX) > 8 || Math.abs(t.clientY - cpSwY) > 8) closeCpMenu(); }, { passive: true });
          layer.addEventListener('wheel', e => { if (!(cpMenuEl && cpMenuEl.contains(e.target))) closeCpMenu(); }, { passive: true });
          document.body.appendChild(layer);
          if (window.haptic) window.haptic(8);
        }

        // ---- Contact info rows: outline icon, label, value, grey chevron, no panel behind ----
        const CP_PATHS = {
          image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
          storage:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
          bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
          star:'<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
          ban:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
          flag:'<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>',
          eraser:'<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
          trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
          logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
          personPlus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
          bellOff:'<path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/>',
          comment:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
          phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
          video:'<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
          search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
          share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
          at:'<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
          heart:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
          plus:'<path d="M12 5v14"/><path d="M5 12h14"/>',
          send:'<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>'
        };
        function cpIcon(name){
          if (name === 'users') return Icon('users','w-[22px] h-[22px]');
          // Message: the same icon as Chats in the bottom bar
          if (name === 'comment' && typeof navLineIcon === 'function') { try { return String(navLineIcon('messages', '')).replace('<svg', '<svg width="22" height="22" style="width:22px;height:22px"'); } catch (e) {} }
          // People / invite: the app's own people icon. Share: three dots joined by lines.
          if (name === 'people' && typeof membersOutlineIcon === 'function') return String(membersOutlineIcon('')).replace('<svg', '<svg width="22" height="22" style="width:22px;height:22px"');
          if (name === 'shareNet') return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/></svg>`;
          return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CP_PATHS[name] || ''}</svg>`;
        }
        function cpTgIcon(name){ return cpIcon(name); }
        function cpProfileUsername(){
          try {
            const meta = activeConvoMetaSafe(activeConvoId);
            const c = (meta && meta.otherUserId && typeof personProfileCache !== 'undefined') ? personProfileCache[meta.otherUserId] : null;
            const u = c && c.details && c.details.username;
            return u ? String(u).replace(/^@/, '') : '';
          } catch (e) { return ''; }
        }
        function cpShareContact(){
          const u = cpProfileUsername();
          if (!u) return;
          const link = window.location.origin + '/u/' + encodeURIComponent(u);
          const meta = activeConvoMetaSafe(activeConvoId);
          if (navigator.share) {
            navigator.share({ title: (meta && meta.name) || u, text: 'Check out @' + u + ' on Stittch', url: link }).catch(() => {});
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            (function(b){ return navigator.clipboard.writeText(link).then(() => stitchCopiedOr(b, () => { try { pushInAppNotification('Link copied', 'Profile link copied to your clipboard.'); } catch (e) {} })); })(window.stitchEventBtn && stitchEventBtn()).catch(() => {});
          }
        }
        function cpOpenSearch(){ closeConvoProfile(); setTimeout(() => { try { openConvoSearch(); } catch (e) {} }, 60); }
        function cpOpenStarred(){ closeConvoProfile(); setTimeout(() => { try { openStarredMessages(); } catch (e) {} }, 60); }
        function cpRow(icon, label, val, onclick, danger){
          return `
            <button onclick="${onclick}" class="cp-row cp-press w-full flex items-center text-left${danger ? ' cp-row-danger' : ''}" style="gap:14px;padding:13px 0;">
              <span class="cp-ico flex items-center justify-center flex-shrink-0" style="width:24px;">${cpIcon(icon)}</span>
              <span class="cp-lbl flex-1 min-w-0 truncate" style="font-size:15px;font-weight:500;">${label}</span>
              ${val ? `<span class="cp-val flex-shrink-0" style="font-size:13px;">${val}</span>` : ''}
              ${danger ? '' : RowArrow('w-4 h-4 text-gray-300 flex-shrink-0')}
            </button>`;
        }
        function cpToggleRow(icon, label, checked, onclick){
          return `
            <div class="cp-row flex items-center w-full" style="gap:14px;padding:13px 0;">
              <span class="cp-ico flex items-center justify-center flex-shrink-0" style="width:24px;">${cpIcon(icon)}</span>
              <span class="cp-lbl flex-1 min-w-0 truncate" style="font-size:15px;font-weight:500;">${label}</span>
              <button onclick="${onclick}" aria-label="${label}" class="relative flex-shrink-0" style="width:44px;height:26px;border-radius:9999px;border:1px solid ${checked ? 'transparent' : '#d1d5db'};background:${checked ? `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` : '#e5e7eb'};transition:background .15s ease;">
                <span data-sw="${checked ? 1 : 0}" data-swx="18" style="position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.35);transform:translateX(${checked ? '18px' : '0'});transition:transform .5s cubic-bezier(.34,1.56,.64,1);"></span>
              </button>
            </div>`;
        }

        function cpCreateCollabWith(){
          const meta = activeConvoMetaSafe(activeConvoId);
          closeOverlay();
          openNewCollaboration();
          // Pre-select this person when they are in the picker list
          try {
            const c = newCollabContactSource().find(x => x.otherUserId && x.otherUserId === meta.otherUserId);
            if (c) { newCollabSelected.add(c.id); openOverlay('newCollaboration'); }
          } catch (e) {}
        }
        // ---- Add this person to a collaboration you are already in ----
        function cpAddTargets(dmId){
          const meta = convoMeta[dmId] || {};
          const uid = meta.otherUserId;
          return collabConvos.filter(c => {
            const m = convoMeta[c.id] || {};
            const canAdd = m.createdBy === 'me' || (typeof isMe === 'function' && isMe(m.createdBy)) || !!m.membersCanAdd;
            const already = (m.members || []).some(x => (uid && x.otherUserId === uid) || (!uid && x.name === meta.name));
            return canAdd && !already;
          });
        }
        function cpAddToCollabs(){
          const dmId = activeConvoId;
          const meta = convoMeta[dmId];
          if (!dmId || !meta) return;
          if (!meta.otherUserId) { openAppAlertModal('This contact cannot be added to a collaboration yet.'); return; }
          window.__cpAddDm = dmId;
          const list = cpAddTargets(dmId);
          const ov = document.getElementById('overlay');
          if (!ov) return;
          ov.innerHTML = `
            <div class="px-5 pb-3 flex-shrink-0 border-b border-gray-100" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center gap-4">
                <button onclick="activeConvoId='${dmId}'; renderConvoProfile()" class="flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-lg font-display truncate grad-text">Add to collaborations</div>
                  <div class="text-xs text-gray-400 truncate">Choose where to add ${escapeHtml(meta.name)}</div>
                </div>
              </div>
            </div>
            <div class="flex-1 overflow-y-auto px-5">
              <div class="flat-list cp-list">
                ${list.length ? list.map(c => `
                  <button onclick="cpAddPersonToCollab('${c.id}')" class="w-full flex items-center gap-3 py-3 text-left cp-press">
                    <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                    <div class="flex-1 min-w-0 text-[15px] truncate" style="color:inherit;">${escapeHtml(c.name)}</div>
                    ${RowArrow('w-4 h-4 text-gray-300 flex-shrink-0')}
                  </button>`).join('') : `<div class="text-center text-gray-400 text-sm py-10">No collaborations to add ${escapeHtml(meta.name)} to. They may already be in all of yours, or only the creator can add people.</div>`}
              </div>
            </div>`;
        }
        function cpAddPersonToCollab(collabId){
          const dmId = window.__cpAddDm;
          const dm = convoMeta[dmId], gm = convoMeta[collabId];
          if (!dm || !gm || !dm.otherUserId) return;
          if ((gm.members || []).some(x => x.otherUserId === dm.otherUserId)) { openAppAlertModal(dm.name + ' is already in ' + gm.name + '.'); return; }
          const contact = { otherUserId: dm.otherUserId, name: dm.name, avatarBg: dm.avatarBg, icon: dm.icon, photo: dm.photo || null };
          gm.members = (gm.members || []).concat([Object.assign({ mine: false }, contact)]);
          queueSaveUserState();
          activeConvoId = dmId;
          renderConvoProfile();
          const myName = (typeof profileData !== 'undefined' && profileData.name) || 'Someone';
          collabAddMembersRemote(collabId, gm.name, [contact]).then(ok => {
            if (!ok) {
              gm.members = (gm.members || []).filter(x => x.otherUserId !== contact.otherUserId);
              queueSaveUserState();
              openAppAlertModal('Could not add ' + dm.name + ' to ' + gm.name + '. Check your connection and try again.');
              return;
            }
            openAppAlertModal(dm.name + ' was added to ' + gm.name + '.');
            sendGroupSystemEvent(collabId, `${myName} added ${dm.name} to the group`, { excludeUserIds: new Set([dm.otherUserId]) });
            sendPushTo(dm.otherUserId, { title: 'Added to a group', body: `${myName} added you to "${gm.name}"`, tag: 'collab-add-' + collabId, data: { kind: 'collab_add', convoId: collabId } });
          });
        }
        function openConvoManageStorage(){
          const { images, docs } = collectConvoMedia(activeConvoId);
          const bytes = images.concat(docs).reduce((n, f) => n + (Number(f.size) || 0), 0);
          const mb = bytes ? (bytes / 1048576).toFixed(1) + ' MB' : 'no files';
          openAppAlertModal('Files shared in this chat: ' + (images.length + docs.length) + ' (' + mb + '). Open Media, links and docs to view them.');
        }
        function clearConvoChatConfirm(){
          if (!activeConvoId) return;
          const id = activeConvoId;
          openAppConfirmModal('Clear this chat?', 'Your messages here will be removed. This can\'t be undone.', 'Clear', function(){
            clearConvoChat();
            deleteConvoMessagesRemote(id);
            renderConvoProfile();
          });
        }

        let reportedConvos = new Set();
        let deletedForMeMessageIds = new Set();

        function isConvoReported(id){
          return reportedConvos.has(id);
        }

        // The admins get the name, the reason and who reported it. The messages stay private.
        function reportConvo(){
          const cid = activeConvoId, meta = convoMeta[cid];
          if (!cid || isConvoReported(cid)) return;
          const group = !!(meta && meta.icon === 'users');
          contentReportAsk(async reason => {
            const ok = await contentReportSend('chat', cid, group ? null : meta && meta.otherUserId, reason, { name: (meta && meta.name) || '', group, reportedAt: new Date().toISOString() });
            if (!ok) return;
            reportedConvos.add(cid);
            queueSaveUserState();
            openAppAlertModal(`Thank you. Our team will look at your report about ${meta && meta.name ? meta.name : 'this chat'}.`);
            if (activeConvoId !== cid || currentOverlayKind !== 'conversation') return;
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = conversationHTML();
            initConvoJumpToLatestButton();
            syncContactPanelAfterChange();
          });
        }

        // Desktop: keep the right-hand contact panel in step after report / block from the chat menu
        function syncContactPanelAfterChange(){
          try { if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact' && typeof renderRightPanelBody === 'function') renderRightPanelBody(); } catch (e) {}
        }

        function clearConvoChat(){
          if (!activeConvoId) return;
          conversationMessages[activeConvoId] = [];
          const log = document.getElementById('convo-log');
          if (log) log.innerHTML = convoLogHTML();
        }

        function isConvoBlocked(meta){
          return !!meta && blockedAccounts.some(b => b.name === meta.name);
        }


        // ---- Message request banner: shown at the top of a chat with someone who is not a connection ----
        function convoConnectState(){
          const meta = (typeof convoMeta !== 'undefined' && activeConvoId) ? convoMeta[activeConvoId] : null;
          if (!meta || !meta.otherUserId || meta.icon === 'users') return null;
          const id = String(activeConvoId || '');
          if (id.indexOf('dm-') !== 0) return null;
          if (isUserInMyNetwork(meta.otherUserId)) return null;
          if (isConvoPersonInMyNetwork(activeConvoId, meta)) return null;
          if (isConvoBlocked(meta)) return null;
          // Ask the connections table before showing an invite, so a real connection never sees one
          if (!connectionEverChecked.has(meta.otherUserId)) { verifyConnectionWith(meta.otherUserId); return null; }
          const incoming = requestConvos.find(c => c.otherUserId === meta.otherUserId);
          if (incoming) return { kind: 'incoming', meta, req: incoming };
          if (isConnectionRequestPendingTo(meta.otherUserId)) return { kind: 'sent', meta };
          return { kind: 'stranger', meta };
        }
        function convoConnectBannerHTML(){
          const st = convoConnectState();
          if (!st) return '';
          const name = escapeHtml(convoDisplayName(st.meta));
          if (st.kind === 'sent') {
            return `<div id="convo-connect-banner" class="ccb ccb-note">
              <div class="ccb-txt"><div class="ccb-title">Invitation sent</div><div class="ccb-sub">You will be connected as soon as ${name} accepts.</div></div>
            </div>`;
          }
          const title = `<span style="display:flex;max-width:100%"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${name}</span><span style="white-space:nowrap;flex-shrink:0">&nbsp;wants to connect</span></span>`;
          const sub = st.kind === 'incoming' ? 'Accept the invite to chat and call freely, or reject it.' : 'You are not connected yet. Accept the invite to chat and call freely, or reject it.';
          const yes = 'Accept invite';
          const no = 'Reject';
          return `<div id="convo-connect-banner" class="ccb">
            <div class="ccb-row">
              <div class="ccb-txt" style="min-width:0;flex:1"><div class="ccb-title" style="--ccl:${Math.max(18, String(convoDisplayName(st.meta) || '').length + 17)}">${title}</div><div class="ccb-sub">${sub}</div></div>
            </div>
            <div class="ccb-actions">
              <button onclick="convoBannerAccept()" class="ccb-btn ccb-yes">${yes}</button>
              <button onclick="convoBannerReject()" class="ccb-btn ccb-no">${no}</button>
            </div>
          </div>`;
        }
        function refreshConvoConnectBanner(){
          const el = document.getElementById('convo-connect-banner');
          const html = convoConnectBannerHTML();
          if (el && el.classList.contains('ccb-done')) return;
          if (el && html) el.outerHTML = html;
          else if (el && !html) {
            // Invite just got accepted (by either side): say so, then slide the panel away
            const meta = (typeof convoMeta !== 'undefined' && activeConvoId) ? convoMeta[activeConvoId] : null;
            if (meta && meta.otherUserId && isUserInMyNetwork(meta.otherUserId)) {
              const nm = escapeHtml(convoDisplayName(meta));
              el.className = 'ccb ccb-note ccb-done';
              el.innerHTML = `<div class="ccb-txt"><div class="ccb-title">You are now connected with ${nm}</div><div class="ccb-sub">You can chat and call freely.</div></div>`;
              setTimeout(() => { el.classList.add('ccb-out'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 450); }, 2600);
            } else el.remove();
          }
          else if (!el && html) {
            const wrap = document.getElementById('convo-log-wrap');
            if (wrap) wrap.insertAdjacentHTML('beforebegin', html);
          }
        }

        // Someone texted me without a connection request: "Accept invite" connects us right away on the server
        // (the database rule only allows it for someone who really messaged me). If that is not possible, fall back
        // to sending my own invitation like before.
        async function acceptMessageInvite(otherUserId){
          if (!otherUserId) return false;
          const sb = getSupabaseClient();
          let result = null;
          try {
            if (sb) {
              const { data, error } = await sb.rpc('accept_message_invite', { other_user: otherUserId });
              if (!error) result = data;
            }
          } catch (e) {}
          if (result === 'accepted' || result === 'already') {
            confirmedConnectionIds.add(otherUserId);
            connectionEverChecked.add(otherUserId);
            try {
              convoArrays().flat().forEach(c => {
                const oid = (convoMeta[c.id] && convoMeta[c.id].otherUserId) || c.otherUserId;
                if (c && oid === otherUserId) c.network = true;
              });
              for (let i = requestConvos.length - 1; i >= 0; i--) if (requestConvos[i].otherUserId === otherUserId) requestConvos.splice(i, 1);
            } catch (e) {}
            try { if (typeof removeFromDiscover === 'function') removeFromDiscover(otherUserId); } catch (e) {}
            try { if (typeof clearRequestSentLocally === 'function') clearRequestSentLocally(otherUserId); } catch (e) {}
            try { if (cachedNetworkCount !== null) cachedNetworkCount += 1; } catch (e) {}
            try { queueSaveUserState(); } catch (e) {}
            try { if (typeof refreshNetworkCount === 'function') refreshNetworkCount(); } catch (e) {}
            try { if (typeof currentTab !== 'undefined' && currentTab === 3) renderInboxTab(); } catch (e) {}
            try { if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges(); } catch (e) {}
            return true;
          }
          if (typeof sendConnectionRequestTo === 'function') return sendConnectionRequestTo(otherUserId);
          return false;
        }

        // Texting someone who is not connected sends them a connection invite straight away (once per person).
        const autoInviteTried = new Set();
        async function autoInviteAfterMessage(otherUserId){
          try {
            if (!otherUserId || autoInviteTried.has(otherUserId)) return;
            autoInviteTried.add(otherUserId);
            if (isUserInMyNetwork(otherUserId)) return;
            const sb = getSupabaseClient();
            const myId = await getCurrentUserId();
            if (!sb || !myId) { autoInviteTried.delete(otherUserId); return; }
            const { data: rows, error } = await sb.from(CONNECTION_REQUESTS_TABLE)
              .select('status, from_user, to_user')
              .or(`and(from_user.eq.${myId},to_user.eq.${otherUserId}),and(from_user.eq.${otherUserId},to_user.eq.${myId})`);
            if (error) { autoInviteTried.delete(otherUserId); return; }
            const list = rows || [];
            if (list.some(r => r.status === 'accepted')) { confirmedConnectionIds.add(otherUserId); return; }
            if (list.some(r => r.status === 'pending')) return;                                   // an invite is already open
            if (list.some(r => r.status === 'rejected' && r.from_user === myId)) return;          // they said no before: do not nag
            if (typeof sendConnectionRequestTo === 'function') await sendConnectionRequestTo(otherUserId);
            try { refreshConvoConnectBanner(); } catch (e) {}
          } catch (e) { autoInviteTried.delete(otherUserId); }
        }

        function convoBannerAccept(){
          const st = convoConnectState();
          if (!st) return;
          if (st.kind === 'incoming') { acceptRequest(st.req.id); }
          else if (st.kind === 'stranger') { acceptMessageInvite(st.meta.otherUserId).then(() => refreshConvoConnectBanner()).catch(() => {}); }
          refreshConvoConnectBanner();
          setTimeout(refreshConvoConnectBanner, 400); setTimeout(refreshConvoConnectBanner, 1200); setTimeout(refreshConvoConnectBanner, 2500);
        }
        function convoBannerReject(){
          const st = convoConnectState();
          if (!st) return;
          if (st.kind === 'incoming') { rejectRequest(st.req.id); }
          else { toggleBlockConvoContact(); return; }
          refreshConvoConnectBanner();
        }

        function toggleBlockConvoContact(){
          const meta = convoMeta[activeConvoId];
          if (!meta) return;
          if (isConvoBlocked(meta)) {
            unblockAccount(meta.name);
          } else {
            blockAccount(meta.name, meta.icon, meta.avatarBg, meta.photo, meta.otherUserId);
          }
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = conversationHTML();
          initConvoJumpToLatestButton();
          syncContactPanelAfterChange();
        }

        function convoLastSeenText(meta){
          // Someone typing/recording is more useful than the static member list, so it takes
          // priority even in a collaboration
          if (activeConvoId && recordingByConvo[activeConvoId]) return 'recording audio...';
          if (activeConvoId && typingByConvo[activeConvoId]) return 'typing...';
          if (meta.icon === 'users') {
            const names = orderedCollabMemberNames(meta.members);
            return names.length ? names.join(', ') : 'Group';
          }
          if (meta.otherUserId && isBlockedWith(meta.otherUserId)) return '';
          if (meta.otherUserId && isUserOnline(meta.otherUserId)) return 'Online';
          // "Last seen" is only for people in my network: strangers (e.g. someone I messaged from
          // their glimpse) get no last-seen line at all
          if (meta.otherUserId && !isUserInMyNetwork(meta.otherUserId)) return '';
          return formatLastActiveText(lastActiveById[meta.otherUserId] || meta.lastActive);
        }

        // Puts "You" first, then everyone else in their existing order
        function orderedCollabMemberNames(members){
          const list = (members || []).filter(Boolean);
          const mine = list.filter(m => m.mine).map(() => 'You');
          const others = list.filter(m => !m.mine).map(m => m.name).filter(Boolean);
          return mine.concat(others);
        }

        function orderedCollabMembers(members){
          const list = (members || []).filter(Boolean);
          const mine = list.filter(m => m.mine);
          const others = list.filter(m => !m.mine);
          return mine.concat(others);
        }

        function formatLastActiveText(lastActive){
          if (!lastActive) return ''; // not known yet: say nothing rather than guess
          const then = new Date(lastActive);
          const thenMs = then.getTime();
          if (!thenMs || Number.isNaN(thenMs)) return '';
          const now = new Date();
          const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
          const diffDays = Math.round((startOfDay(now) - startOfDay(then)) / 86400000);
          const timeStr = then.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
          if (diffDays <= 0) return `last seen today at ${timeStr}`;
          if (diffDays === 1) return `last seen yesterday at ${timeStr}`;
          if (diffDays < 7) return `last seen ${then.toLocaleDateString(undefined, { weekday: (window.innerWidth >= 1100 ? 'long' : 'short') })} at ${timeStr}`; // short day on phones so AM/PM still fits
          return `last seen ${then.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: then.getFullYear() === now.getFullYear() ? undefined : 'numeric' })} at ${timeStr}`;
        }

        function conversationHTML(){
          const meta = activeConvoMetaSafe(activeConvoId);
          return `
            <div class="cv-tg-head cv-wa-head flex items-center flex-shrink-0" style="padding-top:calc(var(--top-safe-pad) + 6px);padding-bottom:6px;padding-left:2px;padding-right:2px;gap:2px;">
              <button onclick="closeConversationOverlay()" aria-label="Back" class="cv-wa-back">${gradIcon(IconBold('back','w-5 h-5'))}</button>
              <div class="cv-wa-main flex-1 min-w-0 cursor-pointer" onclick="openConvoProfile()">
                <div id="chat-header-avw" class="av-w${avOnCls(meta)}"><div id="chat-header-avatar" class="cv-wa-avatar mg-av">${avatarInnerHTML(meta, 'w-5 h-5')}</div></div>
                <div class="flex-1 min-w-0">
                  <div class="cv-nm"><div id="chat-header-name" class="truncate grad-text mg-cname${convoDisplayName(meta).length > 20 ? ' cv-long-name' : ''}" style="--nl:${Math.max(6, convoDisplayName(meta).length)};font-family:'Gendy','Montserrat',sans-serif;font-weight:400;font-size:15px;line-height:1.25;">${escapeHtml(convoDisplayName(meta))}</div><span id="chat-header-vb">${chatVerifiedBadge(meta)}</span></div>
                  <div id="chat-header-status" class="text-gray-400 chat-status-scroll" style="font-size:11px;line-height:1.25;">${escapeHtml(convoLastSeenText(meta))}</div>
                </div>
              </div>
              <div class="cv-wa-acts flex items-center flex-shrink-0" style="position:relative;">
                ${meta.isMeeting ? `<button onclick="toggleGroupCallMenu(event)" title="Call" aria-label="Call" class="cv-act cv-act-callgrp cv-call-dd">${gradIcon(Icon('video','w-5 h-5'))}<svg class="cv-call-caret" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M6 9l6 6 6-6z"/></svg></button>`
                  : meta.icon === 'users' ? `<button onclick="startCall(activeConvoId,'video')" title="Call" aria-label="Call" class="cv-act">${gradIcon(Icon('video','w-5 h-5'))}</button>`
                  : `<button onclick="startCall(activeConvoId,'audio')" title="Call" aria-label="Call" class="cv-act cv-act-ph">${gradIcon(Icon('phoneOutline','w-5 h-5')).replace('<svg ', '<svg style="width:var(--cvp,19.5px)!important;height:var(--cvp,19.5px)!important" ')}</button>`}
                <button onclick="toggleConvoOptionsMenu()" title="More" aria-label="More" class="cv-act">${gradIcon('<svg viewBox="0 0 24 24" class="w-5 h-5" fill="currentColor"><circle cx="12" cy="5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.35" fill="currentColor" stroke="none"/></svg>')}</button>
              </div>
            </div>
            ${convoConnectBannerHTML()}
            <div id="convo-pinned-bar" class="flex-shrink-0">${convoPinnedBarHTML()}</div>
            <div id="lw-live-slot" class="flex-shrink-0"></div>
            <div id="cw-slot" class="flex-shrink-0"></div>
            <div id="convo-log-wrap" class="flex-1 relative" style="min-height:0;">
              <div id="convo-log" class="overflow-y-auto p-5 flex flex-col gap-3" style="height:100%;overflow-x:hidden;">
                ${convoLogHTML()}
              </div>
              <button id="convo-jump-latest-btn" onclick="scrollConvoLogToBottom()" title="Jump to latest" class="hidden convo-jump-btn flex items-center justify-center" style="position:absolute;right:16px;bottom:14px;z-index:5;width:36px;height:36px;border-radius:9999px;">${Icon('chevronDown','w-4 h-4')}</button>
            </div>
            <div id="convo-attach-strip" class="flex-shrink-0">${convoAttachStripHTML()}</div>
            <div id="convo-reply-bar" class="flex-shrink-0 items-center gap-2 px-4 py-2" style="display:none;"></div>
            <div id="convo-composer-wrap" class="flex-shrink-0 px-3 pt-2 convo-composer-anim" style="padding-bottom:20px;">
              <input type="file" id="convo-file-input" accept="image/*,video/*,.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" multiple class="hidden" onchange="handleConvoFileSelect(event)">
              <input type="file" id="convo-doc-input" accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" multiple class="hidden" onchange="handleConvoFileSelect(event)">
              <input type="file" id="convo-gallery-input" accept="image/*,video/*" multiple class="hidden" onchange="handleConvoFileSelect(event)">
              <input type="file" id="convo-audio-input" accept="audio/*" multiple class="hidden" onchange="handleConvoFileSelect(event)">
              <div id="convo-attach-backdrop" class="hidden convo-sheet-scrim" onclick="closeConvoAttachSheet()" style="position:fixed;inset:0;z-index:25;"></div>
              <div id="convo-attach-sheet" class="hidden convo-sheet cv-attach-sheet" style="position:fixed;left:0;right:0;bottom:0;z-index:30;">
                <div class="convo-sheet-grabber"></div>
                <div class="cv-attach-grid">
                  ${[
                    ['convo-doc-input','Document','#6b7280','<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" fill="currentColor" stroke="none"/><path d="M14 3v5h5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 13h6M9 16.5h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/>'],
                    ['convo-gallery-input','Gallery','#6b7280','<rect x="3" y="6" width="15" height="13" rx="2.5" fill="currentColor" stroke="none"/><path d="M6 4h13a2 2 0 0 1 2 2v11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.5 17l3.5-4 2.5 2.5 2-2.2 2.5 3.7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>'],
                    ['convo-camera-input','Camera','#6b7280','<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1-1.5h6L16 6h1.5A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="currentColor" stroke="none"/><circle cx="12" cy="12.5" r="3.2" fill="none" stroke="#fff" stroke-width="2"/>'],
                    ['convo-audio-input','Audio','#6b7280','<path d="M4 14v-2a8 8 0 0 1 16 0v2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="3.5" y="13" width="4.5" height="7" rx="2" fill="currentColor" stroke="none"/><rect x="16" y="13" width="4.5" height="7" rx="2" fill="currentColor" stroke="none"/>']
                  ].map(t => `
                  <button type="button" class="cv-attach-item" onclick="pickConvoAttach('${t[0]}')">
                    <span class="cv-attach-tile" style="color:${t[2]};"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">${t[3]}</svg></span>
                    <span class="cv-attach-label">${t[1]}</span>
                  </button>`).join('')}
                </div>
              </div>
              <div class="wa-row">
                <div class="wa-pill convo-composer-pill">
                  ${emojiButtonHTML('convo-input', 'wa-pill-icon', 'color:#6b7280;')}
                  <textarea id="convo-input" placeholder="Message" rows="1" enterkeyhint="enter" oninput="autoGrowConvoInput(this); notifyConvoTyping(); convoMentionCheck(this);" onfocus="handleConvoInputFocus()" onblur="handleConvoInputBlur(); setTimeout(closeConvoMentionPop, 180);" class="wa-textarea convo-composer-textarea" style="max-height:120px;overflow-y:auto;"></textarea>
                  <button onclick="openConvoAttachSheet()" title="Attach" class="wa-pill-icon" style="color:#6b7280;">${Icon('clip','w-5 h-5')}</button>
                  <button id="convo-camera-btn" onclick="document.getElementById('convo-camera-input').click()" title="Camera" class="wa-pill-icon" style="color:#6b7280;">${Icon('camera','w-6 h-6')}</button>
                  <input type="file" id="convo-camera-input" accept="image/*" capture="environment" class="hidden" onchange="handleConvoFileSelect(event)">
                </div>
                <button onclick="convoMainAction()" id="convo-mic-btn" data-mode="mic" title="Hold to record a voice note" class="wa-main-btn" style="touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;" oncontextmenu="return false">${Icon('mic','w-6 h-6')}</button>
              </div>
            </div>`;
        }

        let pendingConvoAttachments = [];

        // ---- Conversation view: attachments (files/voice notes) ----
        function convoFileIcon(type){
          if (type && type.startsWith('image/')) return 'camera';
          if (type && type.startsWith('video/')) return 'video';
          return 'file';
        }

        // File chip shown above the message box once a file is picked: grey chip, file-type badge (zip, pdf...),
        // file name, small x in the corner to remove. Photos show as a square thumbnail.
        function convoAttachStripHTML(){
          if (!pendingConvoAttachments.length) return '';
          const xBtn = i => `<button type="button" class="cv-px" onclick="removeConvoAttachment(${i})" aria-label="Remove file"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>`;
          const pics = [], files = [];
          pendingConvoAttachments.forEach((f, i) => {
            if (f.type && f.type.startsWith('image/') && f.dataUrl) { pics.push(`<div><img src="${escapeHtml(safeChatUrl(String(f.dataUrl)))}" alt="">${xBtn(i)}</div>`); return; }
            const nm = String(f.name || 'File'), ext = String(convoDocExt(nm) || 'file').slice(0, 4).toUpperCase(), size = (f.file && f.file.size) || f.size || 0;
            const big = size >= 1048576 ? (size / 1048576).toFixed(1) + ' MB' : size ? Math.max(1, Math.round(size / 1024)) + ' KB' : '';
            files.push(`<div class="cv-pf"><span class="cv-pi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.500v15A1.500 1.500 0 0 0 7.500 21h9a1.500 1.500 0 0 0 1.500-1.500V7z"/><path d="M14 3v4h4M9 12h6M9 16h4"/></svg>${escapeHtml(ext)}</span><div class="cv-pt"><div class="cv-pn">${escapeHtml(nm)}</div><div class="cv-ps">${escapeHtml([convoFileKind(f), big].filter(Boolean).join(', '))}</div></div>${xBtn(i)}</div>`);
          });
          return `<div class="cv-pend">${pics.length ? `<div class="cv-pp">${pics.join('')}</div>` : ''}${files.join('')}</div>`;
        }
        // The box it sits in is as wide as the typing box under it, whatever the screen
        function convoAttachFit(){
          const s = document.getElementById('convo-attach-strip'), p = document.querySelector('#convo-composer-wrap .wa-pill'); if (!s || !p || !s.firstElementChild) return;
          const a = s.getBoundingClientRect(), b = p.getBoundingClientRect(); if (!b.width) return;
          s.style.setProperty('--cvpl', (b.left - a.left) + 'px'); s.style.setProperty('--cvpr', (a.right - b.right) + 'px'); s.style.setProperty('--cvpb', getComputedStyle(p).borderBottomColor);
        }
        window.addEventListener('resize', convoAttachFit);

        function openConvoAttachSheet(){
          if (window.CW && !CW.guard(activeConvoId, 'media')) return;
          try { const i = document.getElementById('convo-input'); if (i) i.blur(); } catch (e) {}
          const sh = document.getElementById('convo-attach-sheet'), bd = document.getElementById('convo-attach-backdrop');
          if (!sh) { const f = document.getElementById('convo-file-input'); if (f) f.click(); return; }
          sh.classList.remove('hidden'); if (bd) bd.classList.remove('hidden');
        }
        function closeConvoAttachSheet(){
          const sh = document.getElementById('convo-attach-sheet'), bd = document.getElementById('convo-attach-backdrop');
          if (sh) sh.classList.add('hidden'); if (bd) bd.classList.add('hidden');
        }
        function pickConvoAttach(inputId){
          closeConvoAttachSheet();
          const el = document.getElementById(inputId);
          if (el) setTimeout(() => el.click(), 120);
        }

        function handleConvoFileSelect(event){
          if (window.CW && !CW.guard(activeConvoId, 'media')) { try { event.target.value = ''; } catch (e) {} return; }
          const files = Array.from(event.target.files || []);
          const allowed = /^image\/|^video\/|application\/pdf|application\/msword|application\/vnd\.openxmlformats|application\/vnd\.ms-excel|application\/vnd\.ms-powerpoint|text\/plain|text\/csv|application\/zip|^audio\//;
          files.forEach(f => {
            const okType = allowed.test(f.type) || /\.(pdf|pptx?|docx?|xlsx?|csv|txt|zip|jpe?g|png|gif|webp|mp4|mov|webm|mkv|m4v|mp3|m4a|aac|wav|ogg|opus|amr)$/i.test(f.name);
            if (!okType) return;
            const entry = { name: f.name, type: f.type, dataUrl: null, file: f };
            pendingConvoAttachments.push(entry);
            if (f.type && f.type.startsWith('image/')) {
              const reader = new FileReader();
              reader.onload = () => {
                entry.dataUrl = reader.result;
                const strip = document.getElementById('convo-attach-strip');
                if (strip) { strip.innerHTML = convoAttachStripHTML(); convoAttachFit(); setTimeout(convoAttachFit, 60); }
              };
              reader.readAsDataURL(f);
            }
          });
          event.target.value = '';
          const strip = document.getElementById('convo-attach-strip');
          if (strip) { strip.innerHTML = convoAttachStripHTML(); convoAttachFit(); setTimeout(convoAttachFit, 60); }
          setTimeout(convoMainSync, 0);
        }

        function removeConvoAttachment(i){
          pendingConvoAttachments.splice(i, 1);
          setTimeout(convoMainSync, 0);
          const strip = document.getElementById('convo-attach-strip');
          if (strip) { strip.innerHTML = convoAttachStripHTML(); convoAttachFit(); setTimeout(convoAttachFit, 60); }
        }

        // ---- Voice notes: WhatsApp-style recorder ----
        let convoRecorder = null;
        let convoRecordedChunks = [];
        let convoRecordStream = null;
        let convoRecording = false;
        let convoRecordTimerInterval = null;
        let convoPendingVoice = null;
        let convoRecPaused = false, convoRecElapsedMs = 0, convoRecSegStart = 0;
        let convoRecLevels = [], convoRecCtx = null, convoRecAnalyser = null, convoRecBuf = null, convoRecMeterTimer = null;
        let convoRecAudio = null, convoRecAudioUrl = null, convoRecPlayTimer = null, convoRecPlaying = false;
        // As many bars as fit between the timer and the edge, so the wave fills the whole row
        function convoRecBarCount(){
          const wrap = document.getElementById('convo-composer-wrap'), w = wrap ? wrap.clientWidth : 360;
          return Math.max(24, Math.min(160, Math.floor((w - 32 - 38 - 12 - (convoRecPaused ? 50 : 0)) / 5)));
        }
        let convoRecHold = false;          // true while the mic button is held down (press-and-hold recording)
        let convoMicSuppressClick = false; // the click that follows a hold must not start a second recording

        function convoRecElapsed(){ return convoRecElapsedMs + (convoRecPaused ? 0 : (Date.now() - convoRecSegStart)); }

        // Dark mode: the recording timer and waveform use light colours so they stay visible on the dark panel
        function convoRecIsDark(){ return !!(document.body && document.body.classList.contains('dark-mode')); }
        function convoRecPanelHTML(){
          const paused = convoRecPaused;
          const dk = convoRecIsDark();
          const secs = Math.floor(convoRecElapsed() / 1000);
          const iconBtn = 'width:42px;height:42px;border-radius:9999px;display:flex;align-items:center;justify-content:center;flex-shrink:0;';
          const lead = paused
            ? `<button type="button" onclick="toggleConvoRecPreview()" id="convo-rec-play" aria-label="Play" style="${iconBtn}width:34px;height:34px;color:${NAVY};">${Icon(convoRecPlaying ? 'pause' : 'play','w-5 h-5')}</button>`
            : `<span id="convo-rec-time" style="font-weight:400;font-size:15px;min-width:38px;color:${dk ? 'rgba(255,255,255,0.88)' : '#111827'};font-variant-numeric:tabular-nums;">${formatCallTime(secs)}</span>`;
          const trail = paused ? `<span id="convo-rec-time" style="font-weight:400;font-size:13px;color:${dk ? 'rgba(255,255,255,0.6)' : '#6b7280'};font-variant-numeric:tabular-nums;">${formatCallTime(secs)}</span>` : '';
          return `
            <div id="convo-rec-panel" class="vr-panel">
              <div style="display:flex;align-items:center;gap:12px;height:36px;">
                ${lead}
                <div id="convo-rec-wave" style="flex:1;min-width:0;height:34px;display:flex;align-items:center;gap:2px;overflow:hidden;${paused ? '' : 'justify-content:flex-end;'}">
                  ${Array.from({length: convoRecBarCount()}).map(() => '<i style="display:block;width:3px;height:3px;border-radius:2px;flex-shrink:0;background:' + (dk ? 'rgba(255,255,255,0.28)' : 'rgba(10,37,64,0.35)') + ';"></i>').join('')}
                </div>
                ${trail}
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;">
                <button type="button" onclick="discardConvoRecording()" aria-label="Delete recording" style="${iconBtn}color:#ef4444;background:rgba(239,68,68,0.10);">${Icon('trash','w-5 h-5')}</button>
                <button type="button" onclick="${paused ? 'resumeConvoRecording()' : 'pauseConvoRecording()'}" class="font-semibold" style="flex:1;height:42px;border-radius:9999px;background:${dk ? 'rgba(255,255,255,0.12)' : 'rgba(10,37,64,0.07)'};color:${dk ? '#ffffff' : NAVY};display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;">${Icon(paused ? 'mic' : 'pause','w-4 h-4')} ${paused ? 'Resume' : 'Pause'}</button>
                <button type="button" onclick="sendConvoRecording()" aria-label="Send voice note" class="text-white vr-send" style="${iconBtn}background:#1e90ff;">${Icon('send','w-5 h-5')}</button>
              </div>
            </div>`;
        }

        function convoRecShowPanel(){
          const wrap = document.getElementById('convo-composer-wrap');
          if (!wrap) return;
          if (convoRecHold) { convoRecShowHold(); return; }
          convoRecClearHold();
          const old = document.getElementById('convo-rec-panel');
          if (old) old.remove();
          const pill = wrap.querySelector(':scope > div.wa-row');
          if (pill) pill.style.display = 'none';
          wrap.insertAdjacentHTML('beforeend', convoRecPanelHTML());
          convoRecDraw();
        }

        function convoRecHidePanel(){
          convoRecHold = false; convoRecClearHold();
          const panel = document.getElementById('convo-rec-panel');
          if (panel) panel.remove();
          const wrap = document.getElementById('convo-composer-wrap');
          const pill = wrap && wrap.querySelector(':scope > div.wa-row');
          if (pill) pill.style.display = '';
          // The message box is shorter than the recorder: keep the newest message fully in view
          const log = panel && document.getElementById('convo-log');
          if (log && log.scrollHeight - log.scrollTop - log.clientHeight < 160) [0, 160, 420].forEach(ms => setTimeout(() => { log.scrollTop = log.scrollHeight; }, ms));
        }

        function convoRecDraw(){
          const wave = document.getElementById('convo-rec-wave');
          if (!wave) return;
          const bars = wave.children, n = bars.length;
          const dk = convoRecIsDark();
          if (convoRecPaused) {
            // Whole recording squeezed into the bars, with the part already played tinted
            const lv = convoRecLevels, per = Math.max(1, lv.length / n);
            const total = Math.max(1, convoRecElapsed() / 1000);
            const frac = convoRecAudio ? Math.min(1, (convoRecAudio.currentTime || 0) / total) : 0;
            for (let i = 0; i < n; i++) {
              let mx = 0;
              for (let j = Math.floor(i * per); j < Math.min(lv.length, Math.floor((i + 1) * per) + 1); j++) mx = Math.max(mx, lv[j] || 0);
              bars[i].style.height = (3 + Math.round(mx * 26)) + 'px';
              bars[i].style.background = (i / n) < frac ? (dk ? 'rgba(255,255,255,0.92)' : NAVY) : (dk ? 'rgba(255,255,255,0.28)' : 'rgba(10,37,64,0.35)');
            }
          } else {
            const lv = convoRecLevels.slice(-n);
            for (let i = 0; i < n; i++) {
              const at = lv.length - n + i, v = lv[at] || 0;
              bars[i].style.opacity = at < 0 ? '0' : '1';   // the wave grows in from the right as you speak
              bars[i].style.height = (3 + Math.round(v * 28)) + 'px';
              bars[i].style.background = dk ? 'rgba(255,255,255,0.8)' : 'rgba(10,37,64,0.55)';
            }
          }
        }

        function convoRecTick(){
          const t = document.getElementById('convo-rec-time');
          if (t) t.textContent = formatCallTime(Math.floor(convoRecElapsed() / 1000));
        }

        function convoRecStartMeter(){
          try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC || !convoRecordStream) return;
            convoRecCtx = new AC();
            const src = convoRecCtx.createMediaStreamSource(convoRecordStream);
            convoRecAnalyser = convoRecCtx.createAnalyser();
            convoRecAnalyser.fftSize = 512;
            src.connect(convoRecAnalyser);
            convoRecBuf = new Uint8Array(convoRecAnalyser.fftSize);
          } catch (e) { convoRecAnalyser = null; }
          convoRecMeterTimer = setInterval(() => {
            if (convoRecPaused) return;
            let level = 0.1 + Math.random() * 0.2;
            if (convoRecAnalyser) {
              convoRecAnalyser.getByteTimeDomainData(convoRecBuf);
              let sum = 0;
              for (let i = 0; i < convoRecBuf.length; i++) { const d = (convoRecBuf[i] - 128) / 128; sum += d * d; }
              level = Math.min(1, Math.sqrt(sum / convoRecBuf.length) * 5);
            }
            convoRecLevels.push(level);
            convoRecDraw();
          }, 80);
        }

        function convoRecStopMeter(){
          if (convoRecMeterTimer) { clearInterval(convoRecMeterTimer); convoRecMeterTimer = null; }
          if (convoRecCtx) { try { convoRecCtx.close(); } catch (e) {} convoRecCtx = null; }
          convoRecAnalyser = null;
        }

        async function toggleConvoVoiceNote(){
          if (!convoRecording && window.CW && !CW.guard(activeConvoId, 'messages')) return;
          if (convoRecording) return;
          if (convoPendingVoice) { discardConvoPendingVoice(); return; }
          if (!activeConvoId) return;
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
            flashConvoMicMessage('Voice notes not supported here');
            return;
          }
          try {
            convoRecordStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          } catch (err) {
            flashConvoMicMessage(err && err.name === 'NotAllowedError' ? 'Mic access denied' : 'Mic unavailable');
            return;
          }
          if (!activeConvoId || !document.getElementById('convo-mic-btn')) {
            convoRecordStream.getTracks().forEach(t => t.stop());
            convoRecordStream = null;
            return;
          }
          convoRecordedChunks = [];
          try {
            convoRecorder = new MediaRecorder(convoRecordStream);
          } catch (err) {
            flashConvoMicMessage('Recording not supported here');
            convoRecordStream.getTracks().forEach(t => t.stop());
            convoRecordStream = null;
            return;
          }
          convoRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) convoRecordedChunks.push(e.data); };
          convoRecorder.onstop = handleConvoVoiceNoteStop;
          convoRecorder.start(500);
          convoRecording = true;
          convoRecPaused = false; convoRecElapsedMs = 0; convoRecSegStart = Date.now(); convoRecLevels = [];
          convoRecShowPanel();
          convoRecStartMeter();
          sendRecordingBroadcast(true);
          convoRecordTimerInterval = setInterval(convoRecTick, 200);
        }

        function convoRecStopPreview(){
          if (convoRecPlayTimer) { clearInterval(convoRecPlayTimer); convoRecPlayTimer = null; }
          if (convoRecAudio) { try { convoRecAudio.pause(); } catch (e) {} convoRecAudio = null; }
          if (convoRecAudioUrl) { try { URL.revokeObjectURL(convoRecAudioUrl); } catch (e) {} convoRecAudioUrl = null; }
          convoRecPlaying = false;
        }

        function pauseConvoRecording(){
          if (!convoRecording || convoRecPaused || !convoRecorder) return;
          convoRecElapsedMs += Date.now() - convoRecSegStart;
          convoRecPaused = true;
          try { convoRecorder.pause(); convoRecorder.requestData(); } catch (e) {}
          sendRecordingBroadcast(false);
          convoRecShowPanel();
        }

        function resumeConvoRecording(){
          if (!convoRecording || !convoRecPaused || !convoRecorder) return;
          convoRecStopPreview();
          convoRecPaused = false;
          convoRecSegStart = Date.now();
          try { convoRecorder.resume(); } catch (e) {}
          sendRecordingBroadcast(true);
          convoRecShowPanel();
        }

        function toggleConvoRecPreview(){
          if (!convoRecPaused) return;
          if (convoRecPlaying) { if (convoRecAudio) convoRecAudio.pause(); convoRecPlaying = false; if (convoRecPlayTimer) { clearInterval(convoRecPlayTimer); convoRecPlayTimer = null; } convoRecShowPanel(); return; }
          if (!convoRecAudio) {
            const blob = new Blob(convoRecordedChunks, { type: (convoRecorder && convoRecorder.mimeType) || 'audio/webm' });
            if (!blob.size) return;
            convoRecAudioUrl = URL.createObjectURL(blob);
            convoRecAudio = new Audio(convoRecAudioUrl);
            convoRecAudio.onended = () => { convoRecPlaying = false; if (convoRecPlayTimer) { clearInterval(convoRecPlayTimer); convoRecPlayTimer = null; } if (convoRecAudio) convoRecAudio.currentTime = 0; convoRecShowPanel(); };
          }
          convoRecAudio.play().then(() => {
            convoRecPlaying = true;
            convoRecShowPanel();
            convoRecPlayTimer = setInterval(convoRecDraw, 100);
          }).catch(() => {});
        }

        function discardConvoRecording(){ stopConvoVoiceNote(false); }
        function sendConvoRecording(){ stopConvoVoiceNote(true); }

        function stopConvoVoiceNote(send){
          convoRecStopPreview();
          if (convoRecorder && convoRecording) {
            convoRecorder._finalMs = convoRecElapsed();
            convoRecorder._mode = send ? 'send' : 'discard';
            try { convoRecorder.stop(); } catch (e) {}
          }
          convoRecording = false;
          sendRecordingBroadcast(false);
          if (convoRecordTimerInterval) { clearInterval(convoRecordTimerInterval); convoRecordTimerInterval = null; }
        }

        function handleConvoVoiceNoteStop(){
          const rec = convoRecorder;
          const mode = rec && rec._mode;
          const durationSecs = Math.max(1, Math.round(((rec && rec._finalMs) || convoRecElapsed()) / 1000));
          const blob = new Blob(convoRecordedChunks, { type: (rec && rec.mimeType) || 'audio/webm' });
          if (convoRecordStream) { convoRecordStream.getTracks().forEach(t => t.stop()); convoRecordStream = null; }
          convoRecStopMeter();
          convoRecorder = null;
          convoRecordedChunks = [];
          convoRecPaused = false; convoRecElapsedMs = 0; convoRecLevels = [];
          convoRecHidePanel();
          setConvoMicRecordingUI(false);
          if (mode !== 'send' || blob.size === 0 || !activeConvoId) return;
          const reader = new FileReader();
          reader.onload = () => { sendConvoVoiceNote(reader.result, durationSecs, blob); };
          reader.readAsDataURL(blob);
        }

        function setConvoMicRecordingUI(on){
          const inputEl = document.getElementById('convo-input');
          if (inputEl) inputEl.placeholder = (!on && convoPendingVoice) ? `Voice note ready (${formatCallTime(convoPendingVoice.durationSecs)}) -- tap send` : 'Message';
        }

        function discardConvoPendingVoice(){
          convoPendingVoice = null;
          setConvoMicRecordingUI(false);
        }

        function handleConvoSendTap(){
          setTimeout(convoMainSync, 60);
          setTimeout(convoMainSync, 400);
          if (convoRecording) { stopConvoVoiceNote(true); return; }
          if (convoPendingVoice) {
            const { dataUrl, durationSecs, blob } = convoPendingVoice;
            convoPendingVoice = null;
            sendConvoVoiceNote(dataUrl, durationSecs, blob);
            setConvoMicRecordingUI(false);
            return;
          }
          sendConvoMessage();
        }

        function flashConvoMicMessage(msg){
          const inputEl = document.getElementById('convo-input');
          if (!inputEl) return;
          if (!inputEl.__hintPrev) inputEl.__hintPrev = { ph: inputEl.placeholder || 'Message', fs: inputEl.style.fontSize, ws: inputEl.style.whiteSpace, ov: inputEl.style.overflowY };
          inputEl.placeholder = msg;
          // Shrink the hint until the whole line fits in the box (one line, never cut off)
          try {
            const cs = getComputedStyle(inputEl);
            const avail = inputEl.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
            const ctx = document.createElement('canvas').getContext('2d');
            let size = parseFloat(cs.fontSize) || 16;
            while (size > 9) {
              ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily;
              if (ctx.measureText(msg).width <= avail) break;
              size -= 0.5;
            }
            inputEl.style.fontSize = size + 'px';
            inputEl.style.whiteSpace = 'nowrap';
            inputEl.style.overflowY = 'hidden';
          } catch (e) {}
          clearTimeout(inputEl.__hintTimer);
          inputEl.__hintTimer = setTimeout(() => {
            const d = inputEl.__hintPrev; inputEl.__hintPrev = null;
            if (!d) return;
            inputEl.placeholder = d.ph;
            inputEl.style.fontSize = d.fs; inputEl.style.whiteSpace = d.ws; inputEl.style.overflowY = d.ov || 'auto';
          }, 1800);
        }

        function sendConvoVoiceNote(dataUrl, durationSecs, blob){
          if (!activeConvoId) return;
          const localId = 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          // Answering someone: the quote goes with the voice note, and the reply bar closes
          const quote = convoReply && convoReply.convoId === activeConvoId ? '\u2063' + convoReply.name + '\u2063' + convoReply.text + '\u2063' : '';
          if (convoReply) convoClearReply();
          const message = { from: 'me', text: quote, voice: { src: dataUrl, duration: durationSecs }, time: Date.now(), read: false, localId };
          conversationMessages[activeConvoId].push(message);
          const log = document.getElementById('convo-log');
          if (log) { log.innerHTML = convoLogHTML(); log.scrollTop = log.scrollHeight; }
          queueSaveUserState();
          const convoIdAtSend = activeConvoId;
          updateConvoPreview(convoIdAtSend, '🎤 Voice message');

          const meta = convoMeta[convoIdAtSend];
          if (!blob) return;
          const isGroupConvo = !!(meta && meta.icon === 'users' && Array.isArray(meta.members));
          if (!meta || (!meta.otherUserId && !isGroupConvo)) return;

          uploadConvoVoiceToStorage(blob, convoIdAtSend).then(url => {
            if (!url) {
              console.warn('Voice note stayed local-only (upload failed) -- other members will not receive it.');
              flashConvoMicMessage('Voice note not sent (upload failed)');
              return;
            }
            if (meta.otherUserId) {
              sendMessageRemote(convoIdAtSend, meta.otherUserId, quote, url, durationSecs, [], localId).then(id => {
                if (id) { message.id = id; refreshConvoLogIfOpen(convoIdAtSend); }
              });
              return;
            }
            // Group/collaboration voice notes need the same per-member fan-out as text messages
            const recipients = meta.members.filter(m => !m.mine && m.otherUserId);
            Promise.all(recipients.map(m => sendMessageRemote(convoIdAtSend, m.otherUserId, quote, url, durationSecs, [], localId))).then(results => {
              const firstId = results.find(id => id);
              if (firstId) { message.id = firstId; refreshConvoLogIfOpen(convoIdAtSend); }
              const failedCount = results.filter(id => !id).length;
              if (failedCount > 0) {
                pushInAppNotification(
                  'Voice note may not have sent',
                  failedCount === recipients.length
                    ? "This voice note didn't sync to anyone else in the collaboration. Check your connection and try again."
                    : `This voice note didn't reach ${failedCount} of ${recipients.length} member${recipients.length === 1 ? '' : 's'}.`
                );
              }
            });
          });
        }

        // ---- Conversation log rendering (bubbles, timestamps) ----
        function formatConvoDateSeparator(ts){
          const d = new Date(ts);
          const now = new Date();
          const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
          const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
          if (diffDays === 0) return 'Today';
          if (diffDays === 1) return 'Yesterday';
          if (diffDays > 1 && diffDays < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
          return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
        }

        function formatConvoBubbleTime(ts){
          return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
        }

        // Live "typing..." / "recording..." bubble shown at the bottom of the chat (the other person's side)
        function convoTypingBubbleHTML(convoId){
          const rec = !!(convoId && recordingByConvo[convoId]);
          const typ = !!(convoId && typingByConvo[convoId]);
          if (!rec && !typ) return '';
          if (rec) {
            const bars = [0.35,0.6,0.9,0.5,1,0.7,0.4,0.8,0.55,0.3].map((h,i) => `<i style="height:${Math.round(h*20)}px;animation-delay:${(i*0.09).toFixed(2)}s"></i>`).join('');
            return `<div id="convo-typing-bubble" class="cv-live-row" aria-live="polite" aria-label="Recording audio"><div class="cv-live-bubble cv-live-rec"><span class="cv-live-wave">${bars}</span></div></div>`;
          }
          return `<div id="convo-typing-bubble" class="cv-live-row" aria-live="polite" aria-label="Typing"><div class="cv-live-bubble cv-live-typ"><span class="cv-live-dots"><i></i><i></i><i></i></span></div></div>`;
        }
        function syncConvoTypingBubble(convoId){
          const log = document.getElementById('convo-log');
          if (!log) return;
          const want = convoTypingBubbleHTML(convoId);
          const cur = document.getElementById('convo-typing-bubble');
          const kind = h => /cv-live-rec/.test(h) ? 'rec' : (/cv-live-typ/.test(h) ? 'typ' : '');
          if (cur && kind(cur.innerHTML) === kind(want)) return;
          const nearBottom = (log.scrollHeight - log.scrollTop - log.clientHeight) < 140;
          if (cur) cur.remove();
          if (want) log.insertAdjacentHTML('beforeend', want);
          if (want && nearBottom) log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
        }
        function convoLogHTML(){ return chatMediaRewriteHtml(convoLogHTMLInner()) + convoTypingBubbleHTML(activeConvoId); }
        function convoLogHTMLInner(){
          convoGlimpseCards = [];
          const meta = activeConvoMetaSafe(activeConvoId);
          const msgs = conversationMessages[activeConvoId] || [];
          // No skeleton bubbles while the history loads: the chat just stays empty until the messages arrive
          if (!msgs.length && window.__convoHistoryLoading && window.__convoHistoryLoading[activeConvoId]) return '';
          let lastDateKey = null;
          // "N unread messages" pill: goes above the first message that was unread when the chat was opened
          let newIdx = -1, newTotal = 0;
          const nNew = (window.__convoNewAnchor && window.__convoNewAnchor[activeConvoId]) || 0;
          if (nNew > 0) {
            let seen = 0;
            for (let i = msgs.length - 1; i >= 0; i--) {
              if (msgs[i] && msgs[i].from === 'them') { seen++; newIdx = i; newTotal = seen; if (seen >= nNew) break; }
            }
          }
          return msgs.map((m, mi) => {
            const ts = m.time || Date.now();
            const dateKey = new Date(ts).toDateString();
            let separator = '';
            if (dateKey !== lastDateKey) {
              lastDateKey = dateKey;
              separator = `<div class="flex justify-center py-1"><div class="cv-date-pill text-gray-400 bg-gray-100">${formatConvoDateSeparator(ts)}</div></div>`;
            }
            if (mi === newIdx && newTotal > 0) {
              separator += `<div class="flex justify-center py-1" id="convo-new-pill"><div class="cv-new-pill">${newTotal} unread message${newTotal === 1 ? '' : 's'}</div></div>`;
            }
            const timeLabel = formatConvoBubbleTime(ts);
            if (m.from === 'system') {
              const cm = /^(?:(Missed) (voice|video) call(?: declined)?|(Voice|Video) call(?:(?: · |, )(.+)| (declined)))$/i.exec(String(m.text || ''));
              if (cm) {
                const isVideo = /video/i.test(cm[2] || cm[3] || '');
                const missed = !!cm[1];
                const outgoing = m.callDir === 'out';
                const detail = missed ? 'No answer' : (cm[5] ? 'Declined' : (cm[4] ? cm[4].charAt(0).toUpperCase() + cm[4].slice(1) : ''));
                const bad = missed || cm[5] || /^(no answer|call declined|line busy|not connected|cancelled)$/i.test(detail);
                // WhatsApp-style call card: a darker inset card inside the normal Stittch bubble, a round icon
                // (red for missed, soft for the rest), bold title, plain subtitle, time bottom right
                const phoneG = '<path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a1 1 0 00-1.02.24l-1.57 1.97a15.05 15.05 0 01-6.59-6.59l1.97-1.58a1 1 0 00.25-1.02A11.36 11.36 0 018.99 3.5a1 1 0 00-1-1H4.5a1 1 0 00-1 1c0 9.39 7.61 17 17 17a1 1 0 001-1v-3.12a1 1 0 00-1-1z" fill="currentColor"/>';
                const camG = '<path d="M3 7.5A2.5 2.5 0 015.5 5h7A2.5 2.5 0 0115 7.5v9a2.5 2.5 0 01-2.5 2.5h-7A2.5 2.5 0 013 16.5zM16.5 10.2L21 7.6v8.8l-4.5-2.6z" fill="currentColor"/>';
                const arrowG = outgoing
                  ? '<path d="M14 10.5L21 3.5M15.5 3.5H21v5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
                  : '<path d="M21 3.5L14 10.5M14 5v5.5h5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
                const glyph = isVideo
                  ? '<g transform="translate(0,3) scale(.82)">' + camG + '</g>' + '<g transform="translate(5,-1) scale(.7)">' + arrowG + '</g>'
                  : '<g transform="translate(0,3.5) scale(.8)">' + phoneG + '</g>' + '<g transform="translate(5,-1) scale(.7)">' + arrowG + '</g>';
                const title = missed ? (isVideo ? 'Missed video call' : 'Missed voice call') : (isVideo ? 'Video call' : 'Voice call');
                const sub = missed ? 'Tap to call back' : (detail || 'Tap to call back');
                const bubbleStyle = outgoing
                  ? 'background:var(--sent-bubble);border-radius:20px 20px 0 20px;padding:6px;min-width:236px;'
                  : 'border-radius:20px 20px 20px 0;padding:6px;min-width:236px;';
                const bubbleCls = outgoing ? 'text-white' : 'bg-gray-100 text-gray-700';
                const cardBg = outgoing ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.06)';
                const circleBg = outgoing ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.09)';
                const circleColor = (missed || (bad && !outgoing)) ? '#ef4444' : (outgoing ? '#ffffff' : '#6b7280');
                const callBubble = `<div class="${bubbleCls} text-sm" style="${bubbleStyle}">
                    <div class="flex items-center gap-3" style="background:${cardBg};border-radius:15px;padding:10px 12px 9px 10px;">
                      <div class="flex items-center justify-center flex-shrink-0" style="width:46px;height:46px;border-radius:9999px;background:${circleBg};color:${circleColor};"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${glyph}</svg></div>
                      <div class="min-w-0 flex-1">
                        <div class="font-semibold" style="font-size:15px;line-height:1.25;">${title}</div>
                        <div style="font-size:13px;line-height:1.3;opacity:.82;">${escapeHtml(sub)}</div>
                      </div>
                      <span style="align-self:flex-end;margin:0 0 -1px 6px;font-size:10px;line-height:1;white-space:nowrap;${outgoing ? 'color:rgba(255,255,255,.85);' : 'color:#9ca3af;'}">${timeLabel}</span>
                    </div>
                  </div>`;
                const callContent = `<div class="flex flex-col ${outgoing ? 'items-end' : 'items-start'} gap-1" style="max-width:75%;">${callBubble}</div>`;
                const cPressKey = `${activeConvoId}|${ts}`;
                const cPress = `onmousedown="startPress('messageLongPress','${cPressKey}', event)" onmouseup="endPress()" onmouseleave="endPress()" ontouchstart="startPress('messageLongPress','${cPressKey}', event)" ontouchend="endPress()" ontouchmove="movePress(event)" ontouchcancel="endPress()"`;
                const cMenuBtn = `<button type="button" onclick="event.stopPropagation();toggleDesktopMessageMenu('${cPressKey}', event)" class="desktop-msg-menu-btn msg-arrow-btn msg-arrow-media" title="Call options" aria-label="Call options"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;
                const callTap = `onclick="callBackFromEntry('${isVideo ? 'video' : 'audio'}')"`;
                const callContentTap = callContent.replace('<div class="flex flex-col', `<div ${callTap} class="msg-hov cursor-pointer flex flex-col`).replace(/<\/div>\s*$/, cMenuBtn + '</div>');
                const row = outgoing
                  ? `<div class="flex items-start justify-end gap-3" data-cv-key="${cPressKey}" ${cPress}>${callContentTap}</div>`
                  : `<div class="flex items-start gap-3" data-cv-key="${cPressKey}" ${cPress}>${callContentTap}</div>`;
                return separator + row;
              }
              return separator + `<div class="flex justify-center"><div class="text-[11px] text-gray-400 bg-gray-50 rounded-full px-3 py-1">${escapeHtml(m.text)}</div></div>`;
            }
            if ((m.attachments || []).some(f => f && f.type === 'stitch/tutor')) return separator + TC.groupBubbleHTML(m, mi === msgs.length - 1, timeLabel);
            const sharedPosts = (m.attachments || []).filter(f => f.type === 'stitch/post');
            const sharedChallenges = (m.attachments || []).filter(f => f.type === 'stitch/challenge');
            const glimpseReplies = (m.attachments || []).filter(f => f.type === 'stitch/glimpse');
            const liveFiles = (m.attachments || []).filter(f => f.type === 'stitch/livefile');
            const workCards = (m.attachments || []).filter(f => f.type === 'stitch/work');
            const images = (m.attachments || []).filter(f => f.type && f.type.startsWith('image/') && (f.dataUrl || f.url));
            const videos = (m.attachments || []).filter(f => f.type && f.type.startsWith('video/') && (f.url || f.file));
            const files = (m.attachments || []).filter(f => !images.includes(f) && !videos.includes(f) && !sharedPosts.includes(f) && !sharedChallenges.includes(f) && !glimpseReplies.includes(f) && !liveFiles.includes(f) && !workCards.includes(f));
            const hasBubbleContent = (m.voice ? !!meetingChatParse(m.text).body : !!m.text) || files.length > 0;
            const mine = m.from === 'me';
            // A voice note carries its own time and ticks inside the bubble, like a text message
            const voiceMetaIn = !!m.voice && !m.unsent && !hasBubbleContent && !(m.attachments || []).length;
            const voiceHTML = m.voice ? convoVoiceNoteHTML(m.voice, mine, m, voiceMetaIn ? `<span class="vn-meta${mine ? ' cv-meta-mine' : ''}">${convoMsgFlagsHTML(m)}${timeLabel}${mine ? convoReadTicksHTML(m) : ''}</span>` : '', hasBubbleContent ? '' : convoQuoteHTML(m.text, mine, m)) : '';
            // Time (and read ticks on your own messages) sit inside the bubble, bottom right, when the
            // message is just a bubble; messages with photos, videos, voice or shared items keep the line below
            const timeInBubble = hasBubbleContent && !glimpseReplies.length && !m.voice && !m.unsent
              && !(m.attachments || []).some(f => f && (f.type === 'stitch/post' || f.type === 'stitch/challenge' || f.type === 'stitch/livefile' || f.type === 'stitch/work' || (f.type && (f.type.startsWith('image/') || f.type.startsWith('video/')) && (f.dataUrl || f.url || f.file))));
            const inMeta = timeInBubble
              ? `<span class="${mine ? 'cv-meta-mine' : ''}" style="float:right;display:inline-flex;align-items:center;gap:3px;margin:7px 0 -3px 12px;font-size:10px;line-height:1;white-space:nowrap;${mine ? 'color:var(--sent-sub);' : 'color:#9ca3af;'}">${convoMsgFlagsHTML(m)}${timeLabel}${mine ? convoReadTicksHTML(m) : ''}</span>`
              : '';
            const gone = isMsgGone(m);
            const bigEmoji = timeInBubble && !gone ? convoBigEmoji(m) : 0;
            const bubbleHTML = bigEmoji ? `<div class="cv-bub cv-big${mine ? ' mine' : ''}"><div class="cv-big-e n${bigEmoji}" style="${convoPopStyle(m)}">${escapeHtml(String(m.text).trim())}</div>${inMeta}</div>` : glimpseReplies.length ? convoGlimpseBubbleHTML(glimpseReplies, m, mine, convoFileAttachmentsHTML(files, mine)) : hasBubbleContent ? (
              mine
                ? `<div class="cv-bub text-white text-sm" style="background:var(--sent-bubble); border-radius:20px 20px 0 20px;display:flow-root;${files.length ? 'padding:6px;min-width:236px;' : 'padding:10px 16px;'}">${convoFileAttachmentsHTML(files, mine)}${m.text ? `<div style="padding:${files.length ? '8px 10px 3px' : '0'};display:flow-root;">${gone ? msgGoneHTML(mine) : convoTextHTML(m.text, mine, m)}${inMeta}</div>` : (files.length ? `<div style="display:flow-root;padding:0 6px 1px;">${inMeta}</div>` : inMeta)}</div>`
                : `<div class="cv-bub bg-gray-100 text-sm text-gray-700" style="border-radius:20px 20px 20px 0;display:flow-root;${files.length ? 'padding:6px;min-width:236px;' : 'padding:10px 16px;'}">${convoFileAttachmentsHTML(files, mine)}${m.text ? `<div style="padding:${files.length ? '8px 10px 3px' : '0'};display:flow-root;">${gone ? msgGoneHTML(mine) : convoTextHTML(m.text, mine, m)}${inMeta}</div>` : (files.length ? `<div style="display:flow-root;padding:0 6px 1px;">${inMeta}</div>` : inMeta)}</div>`
            ) : '';
            const sharedPostsHTML = convoSharedPostAttachmentsHTML(sharedPosts, mine) + convoSharedChallengeAttachmentsHTML(sharedChallenges, mine) + ((liveFiles.length && window.LW && LW.chatCardHTML) ? LW.chatCardHTML(liveFiles, mine) : '') + ((workCards.length && window.CW && CW.chatCardHTML) ? CW.chatCardHTML(workCards, mine, m) : '');
            const imagesHTML = convoImageAttachmentsHTML(images);
            const videosHTML = convoVideoAttachmentsHTML(videos);
            const footer = timeInBubble || voiceMetaIn ? '' : mine
              ? `<div class="flex items-center gap-1 mt-1 px-1">
                   <span class="text-[10px] text-gray-400 inline-flex items-center gap-1">${convoMsgFlagsHTML(m)}${timeLabel}</span>
                   ${m.unsent ? `<button type="button" onclick="retryUnsentMessage('${escapeForJsAttr(String(activeConvoId))}','${escapeForJsAttr(String(m.localId || ''))}')" class="text-[10px] font-semibold" style="color:#ef4444;">Not delivered · Tap to retry</button>` : convoReadTicksHTML(m)}
                 </div>`
              : `<div class="text-[10px] text-gray-400 mt-1 px-1 inline-flex items-center gap-1">${convoMsgFlagsHTML(m)}${timeLabel}</div>`;
            // Voice notes need an actual (not shrink-wrapped) width to expand into, or width:100% on
            // the bubble has nothing to fill against
            const contentWidthStyle = m.voice ? 'width:80%;max-width:290px;' : 'max-width:75%;';
            const pressKey = `${activeConvoId}|${ts}`;
            // Desktop: a small down arrow in the top-right corner of the message, shown only on hover
            const arrowOnMedia = !!(sharedPostsHTML || imagesHTML || videosHTML || voiceHTML);
            const menuBtn = `<button type="button" onclick="event.stopPropagation();toggleDesktopMessageMenu('${pressKey}', event)" class="desktop-msg-menu-btn msg-arrow-btn${arrowOnMedia ? ' msg-arrow-media' : (mine ? ' msg-arrow-mine' : '')}" title="Message options" aria-label="Message options"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;
            const chipsHTML = convoReactionChipsHTML(activeConvoId, m);
            const content = `
              <div class="msg-hov flex flex-col ${mine ? 'items-end' : 'items-start'} gap-1" style="${contentWidthStyle}">
                ${sharedPostsHTML}
                ${imagesHTML}
                ${videosHTML}
                ${voiceHTML}
                ${bubbleHTML}
                ${chipsHTML}
                ${footer}
                ${menuBtn}
              </div>`;
            const pressHandlers = `onmousedown="startPress('messageLongPress','${pressKey}', event)" onmouseup="endPress()" onmouseleave="endPress()" ontouchstart="startPress('messageLongPress','${pressKey}', event)" ontouchend="endPress()" ontouchmove="movePress(event)" ontouchcancel="endPress()"`;
            const bubble = m.from === 'them' ? `
            <div class="flex items-start gap-3${msgSelHas(pressKey) ? ' msg-sel-on' : ''}" data-cv-key="${pressKey}" ${pressHandlers}>
              ${msgSelCheckHTML(pressKey)}
              ${content}
            </div>` : `
            <div class="flex items-start justify-end gap-3${msgSelHas(pressKey) ? ' msg-sel-on' : ''}" data-cv-key="${pressKey}" ${pressHandlers}>
              ${msgSelCheckHTML(pressKey)}
              ${content}
            </div>`;
            return separator + bubble;
          }).join('');
        }

        let messageActionConvoId = null;
        let messageActionTime = null;

        // ---- Message long-press actions (delete for me/everyone) ----
        let lastMsgLongPressAt = 0;
        function callBackFromEntry(type){
          // A long-press that opened the options sheet must not also start a call
          if (Date.now() - lastMsgLongPressAt < 800 || document.getElementById('message-action-sheet')) return;
          if (!activeConvoId) return;
          startCall(activeConvoId, type);
        }
        function messageLongPress(key){
          if (typeof msgSel !== 'undefined' && msgSel) return;
          lastMsgLongPressAt = Date.now();
          const sep = key.lastIndexOf('|');
          if (sep === -1) return;
          messageActionConvoId = key.slice(0, sep);
          messageActionTime = Number(key.slice(sep + 1));
          if (navigator.vibrate) navigator.vibrate(10);
          if (msgSelPhone()) { msgSelStartFromMenu(); return; }   // phones: action bar in the chat header, no sheet
          let sheet = document.getElementById('message-action-sheet');
          if (!sheet) {
            sheet = document.createElement('div');
            sheet.id = 'message-action-sheet';
            document.body.appendChild(sheet);
          }
          sheet.innerHTML = messageActionSheetHTML();
        }

        function closeMessageActionSheet(){
          const sheet = document.getElementById('message-action-sheet');
          if (sheet) sheet.remove();
          closeDesktopMessageMenu();
          messageActionConvoId = null;
          messageActionTime = null;
        }

        function messageActionSheetHTML(){
          const msgs = (messageActionConvoId && conversationMessages[messageActionConvoId]) || [];
          const msg = msgs.find(m => m.time === messageActionTime);
          const row = r => `<button onclick="${r.fn}" class="w-full flex items-center gap-4 text-left px-5 py-4 text-[15px] font-medium ${r.danger ? 'text-red-500' : 'text-gray-800'}" style="font-family:inherit;">${msgMenuIconSvg(r.icon)}<span>${r.label}</span></button>`;
          return `
            <div class="fixed inset-0 flex items-end justify-center convo-sheet-scrim" style="z-index:60;" onclick="closeMessageActionSheet()">
              <div class="bg-white w-full convo-sheet" style="position:relative;max-width:480px;max-height:88vh;overflow-y:auto;font-family:'Gendy','Montserrat',sans-serif;" onclick="event.stopPropagation()">
                <div class="convo-sheet-grabber"></div>
                <button type="button" onclick="closeMessageActionSheet()" aria-label="Close" style="position:absolute;top:10px;right:12px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;color:#6b7280;z-index:2;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
                <div style="height:20px;"></div>
                ${messageMenuRows(msg).map(row).join('')}
              </div>
            </div>`;
        }

        // ---- Desktop message-options dropdown ("..." button) ----
        function closeDesktopMessageMenu(){
          const menu = document.getElementById('desktop-message-menu');
          if (menu) menu.remove();
        }

        function toggleDesktopMessageMenu(key, evt){
          const alreadyOpenForThisKey = document.getElementById('desktop-message-menu') && messageActionConvoId === key.slice(0, key.lastIndexOf('|')) && messageActionTime === Number(key.slice(key.lastIndexOf('|') + 1));
          closeDesktopMessageMenu();
          if (alreadyOpenForThisKey) { messageActionConvoId = null; messageActionTime = null; return; }

          const sep = key.lastIndexOf('|');
          if (sep === -1) return;
          messageActionConvoId = key.slice(0, sep);
          messageActionTime = Number(key.slice(sep + 1));

          const msgs = (messageActionConvoId && conversationMessages[messageActionConvoId]) || [];
          const msg = msgs.find(m => m.time === messageActionTime);
          const rows = messageMenuRows(msg);
          const reactRow = '';

          const btn = evt.currentTarget;
          const rect = btn.getBoundingClientRect();
          const menuWidth = 210;
          const menuHeightEstimate = rows.length * 46 + (reactRow ? 52 : 0) + 20;
          const dropUp = (window.innerHeight - rect.bottom) < (menuHeightEstimate + 12);
          const top = dropUp ? (rect.top - menuHeightEstimate - 6) : (rect.bottom + 6);
          const left = Math.min(Math.max(8, rect.right - menuWidth), window.innerWidth - menuWidth - 8);

          const menu = document.createElement('div');
          menu.id = 'desktop-message-menu';
          menu.innerHTML = `
            <div class="fixed inset-0" style="z-index:59;" onclick="closeMessageActionSheet()"></div>
            <div class="fixed bg-white rounded-2xl border border-gray-100 py-2 menu-dropdown-inset" style="z-index:60;top:${Math.max(8, top)}px;left:${left}px;width:${menuWidth}px;" onclick="event.stopPropagation()">
              ${reactRow}
              ${rows.map(r => `<button onclick="${r.fn}" class="w-full flex items-center gap-3 text-left px-4 py-2.5 text-sm ${r.danger ? 'text-red-500' : 'text-gray-700'} menu-item-pill">${msgMenuIconSvg(r.icon)}<span>${r.label}</span></button>`).join('')}
            </div>`;
          document.body.appendChild(menu);
        }

        // =====================================================================================
        // Message extras: edit, reactions, pin, star, message info, starred list
        // (Reply already exists as swipe-to-reply; it is now also in the message menu and bar)
        // =====================================================================================
        const MESSAGE_EDIT_WINDOW_MS = 15 * 60 * 1000;
        const MSG_EXTRA_PATHS = {
          star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3 1.2-6.8-5-4.9 6.9-1z"/>',
          pin: '<path d="M12 17v5"/><path d="M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.8l-1.8-.9A2 2 0 0 1 15 10.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
          x: '<path d="M6 6l12 12M18 6 6 18"/>',
          like: '<path d="M7 10v12"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.5l-2.4 8A2 2 0 0 1 17.4 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>',
          heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
          smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
          wow: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="16" rx="2" ry="2.6"/><path d="M9 9h.01M15 9h.01"/>',
          sad: '<circle cx="12" cy="12" r="10"/><path d="M16 16s-1.5-2-4-2-4 2-4 2"/><path d="M9 9h.01M15 9h.01"/>'
        };
        function msgExtraIcon(name, size, fill){
          return `<svg viewBox="0 0 24 24" width="${size || 18}" height="${size || 18}" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${MSG_EXTRA_PATHS[name] || ''}</svg>`;
        }
        const MESSAGE_REACTIONS = [
          { k: 'like', label: 'Like' }, { k: 'heart', label: 'Love' }, { k: 'smile', label: 'Haha' },
          { k: 'wow', label: 'Wow' }, { k: 'sad', label: 'Sad' }
        ];

        function convoRerenderKeepScroll(convoId){
          if (activeConvoId !== convoId) return;
          const log = document.getElementById('convo-log');
          if (!log) return;
          const top = log.scrollTop;
          log.innerHTML = convoLogHTML();
          log.scrollTop = top;
        }

        // ---- Edited / starred markers shown next to the time ----
        function convoMsgFlagsHTML(m){
          if (!m || isMsgGone(m)) return '';
          let out = '';
          if (m.starred) out += `<span style="display:inline-flex;margin-right:1px;">${msgExtraIcon('star', 10, true)}</span>`;
          if (m.edited) out += '<span style="margin-right:3px;">Edited</span>';
          return out;
        }

        // ---- The message the menu / bar is acting on ----
        function msgActionTarget(){
          const convoId = messageActionConvoId, time = messageActionTime;
          const msg = (convoId && (conversationMessages[convoId] || []).find(m => m.time === time)) || null;
          return { convoId, time, msg };
        }

        // ---- Menu rows (shared by the phone sheet and the desktop dropdown) ----
        const MSG_MENU_ICON_PATHS = {
          reply: '<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
          edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
          copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
          forward: '<path d="m15 17 5-5-5-5"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/>',
          star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3 1.2-6.8-5-4.9 6.9-1z"/>',
          pin: '<path d="M12 17v5"/><path d="M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.8l-1.8-.9A2 2 0 0 1 15 10.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
          info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
          select: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
          chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
          trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
        };
        function msgMenuIconSvg(name){
          return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex-shrink:0;">${MSG_MENU_ICON_PATHS[name] || ''}</svg>`;
        }
        function messageMenuRows(msg){
          if (!msg) return [];
          if (isMsgGone(msg)) return [{ label: 'Select', fn: 'msgSelStartFromMenu()', icon: 'select' }, { label: 'Delete', fn: 'msgMenuAskDelete()', danger: true, icon: 'trash' }];
          const rows = [];
          const isCall = msg.from === 'system';
          if (!isCall || /(voice|video) call/i.test(String(msg.text || ''))) rows.push({ label: 'Reply', fn: 'msgMenuReply()', icon: 'reply' });
          if (canEditMessage(msg)) rows.push({ label: 'Edit', fn: 'openEditMessage()', icon: 'edit' });
          if (msg.text && !isCall) rows.push({ label: 'Copy', fn: 'copyActionMessage()', icon: 'copy' });
          if (!isCall) rows.push({ label: 'Forward', fn: 'openForwardMessagePicker()', icon: 'forward' });
          // Collaborations: answer or text the person who sent this message, one to one
          const gMeta = convoMeta[messageActionConvoId];
          if (!isCall && gMeta && gMeta.icon === 'users' && msg.from === 'them' && msg.fromUser) {
            const who = msgSenderInfo(messageActionConvoId, msg);
            rows.push({ label: 'Reply privately', fn: 'msgMenuReplyPrivately()', icon: 'reply' });
            rows.push({ label: 'Message ' + who.name, fn: 'msgMenuMessageSender()', icon: 'chat' });
          }
          if (!isCall) {
            const meta = convoMeta[messageActionConvoId];
            const pinned = !!(meta && meta.pinnedMsg && meta.pinnedMsg.time === msg.time);
            rows.push({ label: pinned ? 'Unpin' : 'Pin', fn: 'msgMenuTogglePin()', icon: 'pin' });
            rows.push({ label: 'Message info', fn: 'openMessageInfo()', icon: 'info' });
          }
          rows.push({ label: 'Select', fn: 'msgSelStartFromMenu()', icon: 'select' });
          rows.push({ label: 'Delete', fn: 'msgMenuAskDelete()', danger: true, icon: 'trash' });
          return rows;
        }

        // ---- Collaborations: who sent a message, and opening a private chat with them ----
        function msgSenderInfo(convoId, msg){
          const meta = convoMeta[convoId] || {};
          const mem = (meta.members || []).find(m => String(m.otherUserId) === String(msg.fromUser)) || {};
          return { id: String(msg.fromUser), name: mem.name || 'Member', photo: mem.photo || null, avatarBg: mem.avatarBg || 'bg-blue-50', username: mem.username || '' };
        }
        async function msgOpenSenderChat(withReply){
          const { convoId, msg } = msgActionTarget();
          closeMessageActionSheet();
          if (!msg || !msg.fromUser) return;
          const who = msgSenderInfo(convoId, msg);
          const label = convoShortLabel(convoReplyLabel(msg)), src = msg;
          let convo = null;
          try { convo = await ensureConvoForUser({ otherUserId: who.id, name: who.name, photo: who.photo, avatarBg: who.avatarBg, username: who.username }); } catch (e) {}
          if (!convo) { if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't open that chat. Please try again."); return; }
          openConversation(convo.id);
          if (withReply) {
            const showIt = () => { convoReply = { convoId: convo.id, name: who.name, text: label, src }; convoShowReply(); const inp = document.getElementById('convo-input'); if (inp) inp.focus(); };
            setTimeout(showIt, 60); setTimeout(showIt, 350);
          }
        }
        function msgMenuReplyPrivately(){ msgOpenSenderChat(true); }
        function msgMenuMessageSender(){ msgOpenSenderChat(false); }

        // ---- Reply / star / pin ----
        function msgMenuReply(){
          const { convoId, time } = msgActionTarget();
          closeMessageActionSheet();
          if (!convoId || time == null) return;
          convoSetReply(convoId + '|' + time);
        }
        function msgSelReply(){
          const sel = msgSelSelected();
          if (sel.length !== 1) return;
          const convoId = msgSel.convoId, time = sel[0].time;
          msgSelExit();
          convoSetReply(convoId + '|' + time);
        }
        function msgMenuToggleStar(){
          const { convoId, msg } = msgActionTarget();
          closeMessageActionSheet();
          if (!msg) return;
          msg.starred = !msg.starred;
          queueSaveUserState();
          convoRerenderKeepScroll(convoId);
        }
        function msgMenuTogglePin(){
          if (window.CW && !CW.guard(activeConvoId, 'pin')) return;
          const { convoId, time, msg } = msgActionTarget();
          closeMessageActionSheet();
          const meta = convoMeta[convoId];
          if (!meta || !msg) return;
          if (meta.pinnedMsg && meta.pinnedMsg.time === time) delete meta.pinnedMsg;
          else meta.pinnedMsg = { time };
          queueSaveUserState();
          refreshConvoPinnedBar();
        }
        function convoMessageLabel(m){
          if (!m) return '';
          const body = meetingChatParse(m.text).body;
          if (body) return body;
          if (m.voice) return 'Voice message';
          if ((m.attachments || []).some(a => a.type && a.type.indexOf('image/') === 0)) return 'Photo';
          if ((m.attachments || []).some(a => a.type && a.type.indexOf('video/') === 0)) return 'Video';
          const file = convoFileOf(m); if (file) return file.name + ', ' + file.kind;
          return convoReplyLabel(m);
        }
        function convoPinnedBarHTML(){
          const meta = convoMeta[activeConvoId];
          const p = meta && meta.pinnedMsg;
          if (!p) return '';
          const m = (conversationMessages[activeConvoId] || []).find(x => x.time === p.time);
          if (!m || isMsgGone(m)) { delete meta.pinnedMsg; queueSaveUserState(); return ''; }
          return `
            <div class="cv-pinbar" onclick="convoJumpToMessage(${Number(p.time)})">
              <span class="cv-pinbar-ic">${msgExtraIcon('pin', 16)}</span>
              <span class="cv-pinbar-tx">${escapeHtml(convoMessageLabel(m).slice(0, 120))}</span>
              <button type="button" class="cv-pinbar-x" onclick="event.stopPropagation();unpinConvoMessage()" title="Unpin" aria-label="Unpin message">${msgExtraIcon('x', 16)}</button>
            </div>`;
        }
        function refreshConvoPinnedBar(){
          const el = document.getElementById('convo-pinned-bar');
          if (el) el.innerHTML = convoPinnedBarHTML();
        }
        function unpinConvoMessage(){
          const meta = convoMeta[activeConvoId];
          if (!meta) return;
          delete meta.pinnedMsg;
          queueSaveUserState();
          refreshConvoPinnedBar();
        }
        function convoJumpToMessage(time){
          const el = document.querySelector('[data-cv-key="' + String(activeConvoId).replace(/"/g, '') + '|' + Number(time) + '"]');
          if (!el) return;
          // Already in view: the chat stays where it is and only the row lights up
          const log = document.getElementById('convo-log'), r = el.getBoundingClientRect(), b = log ? log.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
          if (r.top < b.top + 8 || r.bottom > b.bottom - 8) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          clearTimeout(el._flash); el.classList.remove('cv-flash'); void el.offsetWidth; el.classList.add('cv-flash');
          el._flash = setTimeout(() => el.classList.remove('cv-flash'), 2100);
        }

        // ---- Message info ----
        function openMessageInfo(){
          const { msg } = msgActionTarget();
          closeMessageActionSheet();
          if (!msg) return;
          const fmt = t => new Date(t).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
          const mine = msg.from === 'me';
          const rows = [[mine ? 'Sent' : 'Received', fmt(msg.time)]];
          if (msg.edited) rows.push(['Edited', fmt(msg.edited)]);
          if (mine) rows.push(['Status', msg.unsent ? 'Not delivered' : (msg.read ? 'Seen' : (msg.id != null || msg.ghost ? 'Delivered' : 'Sending'))]);
          const sheet = document.createElement('div');
          sheet.id = 'message-action-sheet';
          sheet.innerHTML = `
            <div class="fixed inset-0 flex items-end justify-center convo-sheet-scrim" style="z-index:60;" onclick="closeMessageActionSheet()">
              <div class="bg-white w-full convo-sheet" style="position:relative;max-width:480px;font-family:'Gendy','Montserrat',sans-serif;" onclick="event.stopPropagation()">
                <div class="convo-sheet-grabber"></div>
                <button type="button" onclick="closeMessageActionSheet()" aria-label="Close" style="position:absolute;top:10px;right:12px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;color:#6b7280;z-index:2;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
                <h3 class="font-display" style="padding:8px 56px 12px 20px;margin:0;color:#1f2937;font-family:'Gendy','Montserrat',sans-serif !important;font-weight:400 !important;font-size:19px;line-height:1.2;letter-spacing:.01em;">Message info</h3>
                ${rows.map(r => `<div class="flex items-center justify-between border-b border-gray-100" style="padding:14px 20px;font-family:'Montserrat',sans-serif;"><span class="text-sm text-gray-500">${r[0]}</span><span class="text-sm font-medium text-gray-800">${escapeHtml(r[1])}</span></div>`).join('')}
                <div style="height:12px;"></div>
              </div>
            </div>`;
          document.body.appendChild(sheet);
        }

        // ---- Starred messages list (this chat) ----
        function openStarredMessages(){ openOverlayFrom('conversation', 'starredMessages'); }
        function starredMessagesHTML(){
          const convoId = activeConvoId;
          const meta = convoMeta[convoId] || {};
          const list = (conversationMessages[convoId] || []).filter(m => m && m.starred && m.from !== 'system');
          const rows = list.map(m => {
            const who = m.from === 'me' ? 'You' : (meta.name || 'Them');
            return `
              <button type="button" onclick="starredMessageJump(${Number(m.time)})" class="w-full text-left border-b border-gray-100" style="padding:14px 20px;">
                <div class="flex items-center justify-between"><span class="text-xs font-semibold" style="color:#1e90ff;">${escapeHtml(who)}</span><span class="text-[11px] text-gray-400">${escapeHtml(new Date(m.time).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</span></div>
                <div class="text-sm text-gray-700 mt-1" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;">${escapeHtml(convoMessageLabel(m))}</div>
              </button>`;
          }).join('');
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
              ${overlayHeader('Starred messages', '20px', null, null, { hideOnScroll:true })}
              ${rows || '<div class="text-sm text-gray-400 text-center" style="padding:60px 24px;line-height:1.5;">No starred messages in this chat.<br>Hold a message and choose Star.</div>'}
            </div>`;
        }
        function starredMessageJump(time){
          overlayGoBack();
          setTimeout(() => {
            const log = document.getElementById('convo-log');
            if (log) log.scrollTop = log.scrollHeight;
            convoJumpToMessage(time);
          }, 120);
        }

        // ---- Edit a message ----
        let editMsgTarget = null;
        function canEditMessage(m){
          if (!m || m.from !== 'me' || m.voice || m.unsent || m.id == null || !m.text || isMsgGone(m)) return false;
          if ((m.attachments || []).length) return false;
          if (!meetingChatParse(m.text).body.trim()) return false;
          return (Date.now() - Number(m.time || 0)) <= MESSAGE_EDIT_WINDOW_MS;
        }
        function openEditMessage(){
          const { convoId, time, msg } = msgActionTarget();
          closeMessageActionSheet();
          startEditMessage(convoId, time, msg);
        }
        function msgSelEdit(){
          const sel = msgSelSelected();
          if (sel.length !== 1) return;
          const convoId = msgSel.convoId, time = sel[0].time, msg = sel[0];
          msgSelExit();
          startEditMessage(convoId, time, msg);
        }
        function startEditMessage(convoId, time, msg){
          if (!msg) return;
          if (!canEditMessage(msg)) {
            if (typeof openAppAlertModal === 'function') openAppAlertModal('You can edit a text message you sent for 15 minutes after sending it.');
            return;
          }
          editMsgTarget = { convoId, time };
          openOverlayFrom('conversation', 'editMessage');
        }
        function editMessageHTML(){
          const t = editMsgTarget;
          const m = t && (conversationMessages[t.convoId] || []).find(x => x.time === t.time);
          if (!m) return `<div class="flex-1 flex flex-col">${overlayHeader('Edit message', '20px', null, null, { deskCrumb: [['Messaging', 'overlayGoBack()'], ['Edit message']] })}<div class="text-sm text-gray-400 text-center" style="padding:60px 24px;">This message is no longer available.</div></div>`;
          const body = meetingChatParse(m.text).body;
          return `
            <div class="flex-1 flex flex-col" style="min-height:0;">
              ${overlayHeader('Edit message', '20px', null, null, { deskCrumb: [['Messaging', 'overlayGoBack()'], ['Edit message']] })}
              <div class="flex-1 overflow-y-auto p-5 flex flex-col justify-end" style="opacity:.55;">
                <div class="flex justify-end"><div class="cv-bub text-white px-4 py-2.5 text-sm" style="max-width:80%;background:var(--sent-bubble);border-radius:20px 20px 0 20px;word-break:break-word;white-space:pre-wrap;">${escapeHtml(body)}</div></div>
              </div>
              <div class="flex-shrink-0 px-3 pt-2" style="padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));">
                <div class="wa-row">
                  <div class="wa-pill convo-composer-pill">
                    <textarea id="edit-msg-input" rows="1" maxlength="4000" aria-label="Edit message" oninput="autoGrowConvoInput(this);editMessageUpdateBtn()" onkeydown="if(event.key==='Enter' && !event.shiftKey && window.innerWidth>=1100){event.preventDefault();saveEditedMessage();}" class="wa-textarea">${escapeHtml(body)}</textarea>
                  </div>
                  <button type="button" id="edit-msg-save" onclick="saveEditedMessage()" title="Save" aria-label="Save changes" class="wa-main-btn">${MSG_SEL_ICONS.chk.replace('width="14" height="14"', 'width="24" height="24"')}</button>
                </div>
              </div>
            </div>`;
        }
        function editMessageAfterOpen(){
          const el = document.getElementById('edit-msg-input');
          if (!el) return;
          try { autoGrowConvoInput(el); } catch (e) {}
          editMessageUpdateBtn();
          setTimeout(() => { try { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }, 80);
        }
        function editMessageUpdateBtn(){
          const el = document.getElementById('edit-msg-input'), btn = document.getElementById('edit-msg-save');
          if (!el || !btn) return;
          const t = editMsgTarget;
          const m = t && (conversationMessages[t.convoId] || []).find(x => x.time === t.time);
          const same = !m || el.value.trim() === meetingChatParse(m.text).body.trim();
          const off = !el.value.trim() || same;
          btn.disabled = off;
          btn.style.opacity = off ? '.45' : '1';
        }
        async function editMessageRemote(convoId, m, newText){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            let q = sb.from(MESSAGES_TABLE).update({ text: newText, edited_at: new Date().toISOString() }).eq('convo_id', convoId);
            q = m.localId ? q.eq('local_id', m.localId) : q.eq('id', m.id);
            const { error } = await q;
            if (error) { console.warn('Editing a message failed:', error); return false; }
            return true;
          } catch (e) { console.warn('Editing a message threw an error:', e); return false; }
        }
        async function saveEditedMessage(){
          const t = editMsgTarget;
          const input = document.getElementById('edit-msg-input');
          if (!t || !input) return;
          const m = (conversationMessages[t.convoId] || []).find(x => x.time === t.time);
          if (!m) { overlayGoBack(); return; }
          const parsed = meetingChatParse(m.text);
          const body = input.value.trim();
          if (!body) return;
          if (body === parsed.body.trim()) { editMsgTarget = null; overlayGoBack(); return; }
          if (!canEditMessage(m)) {
            if (typeof openAppAlertModal === 'function') openAppAlertModal('You can edit a text message you sent for 15 minutes after sending it.');
            return;
          }
          // A reply keeps its quoted line; only the message part changes
          const prefix = parsed.rname ? '\u2063' + parsed.rname + '\u2063' + parsed.rquote + '\u2063' : '';
          const newText = prefix + body.slice(0, Math.max(1, 4000 - prefix.length));
          const oldText = m.text, oldEdited = m.edited;
          m.text = newText;
          m.edited = Date.now();
          queueSaveUserState();
          const convoId = t.convoId;
          editMsgTarget = null;
          const found = (typeof findConvoAndArray === 'function') ? findConvoAndArray(convoId) : null;
          if (found && typeof syncConvoPreviewFromMessages === 'function' && syncConvoPreviewFromMessages(found.arr[found.idx])) queueSaveUserState();
          overlayGoBack();
          setTimeout(() => {
            const log = document.getElementById('convo-log');
            if (log) log.scrollTop = log.scrollHeight;
          }, 80);
          const ok = await editMessageRemote(convoId, m, newText);
          if (!ok) {
            m.text = oldText; m.edited = oldEdited;
            queueSaveUserState();
            if (found && typeof syncConvoPreviewFromMessages === 'function') syncConvoPreviewFromMessages(found.arr[found.idx]);
            convoRerenderKeepScroll(convoId);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't edit this message. Please try again.");
          }
        }

        // ---- Reactions ----
        const MESSAGE_REACTIONS_TABLE = 'message_reactions';
        let convoReactions = {};          // convoId -> { messageKey -> { userId -> kind } }
        let reactionsMyId = null;
        let reactionsChannel = null;
        let reactionsUnavailable = false; // the table isn't there yet: quietly skip reactions
        function msgKeyOf(m){
          if (!m) return null;
          if (m.localId) return String(m.localId);
          if (m.id != null) return 'id_' + m.id;
          return null;
        }
        function reactionsFor(convoId, m){
          const k = msgKeyOf(m);
          return (k && convoReactions[convoId] && convoReactions[convoId][k]) || null;
        }
        function reactionSet(convoId, key, userId, kind){
          if (!convoReactions[convoId]) convoReactions[convoId] = {};
          if (!convoReactions[convoId][key]) convoReactions[convoId][key] = {};
          if (kind) convoReactions[convoId][key][userId] = kind;
          else {
            delete convoReactions[convoId][key][userId];
            if (!Object.keys(convoReactions[convoId][key]).length) delete convoReactions[convoId][key];
          }
        }
        async function loadConvoReactions(convoId){
          if (reactionsUnavailable) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            reactionsMyId = reactionsMyId || await getCurrentUserId();
            const { data, error } = await sb.from(MESSAGE_REACTIONS_TABLE).select('message_key,user_id,kind').eq('convo_id', convoId);
            if (error) { reactionsUnavailable = true; return; }
            convoReactions[convoId] = {};
            (data || []).forEach(r => reactionSet(convoId, r.message_key, r.user_id, r.kind));
            convoRerenderKeepScroll(convoId);
            ensureReactionsChannel();
          } catch (e) { reactionsUnavailable = true; }
        }
        function ensureReactionsChannel(){
          if (reactionsChannel || reactionsUnavailable) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            reactionsChannel = sb.channel('message-reactions')
              .on('postgres_changes', { event: '*', schema: 'public', table: MESSAGE_REACTIONS_TABLE }, (payload) => {
                const row = payload.eventType === 'DELETE' ? payload.old : payload.new;
                if (!row || !row.convo_id || !row.message_key || !row.user_id) return;
                reactionSet(row.convo_id, row.message_key, row.user_id, payload.eventType === 'DELETE' ? null : row.kind);
                convoRerenderKeepScroll(row.convo_id);
              })
              .subscribe();
          } catch (e) { reactionsChannel = null; }
        }
        function messageReactionRowHTML(msg, small){
          if (!msg || msg.from === 'system' || !msgKeyOf(msg) || reactionsUnavailable) return '';
          const mineKind = reactionsMyId && (reactionsFor(messageActionConvoId, msg) || {})[reactionsMyId];
          return `<div class="cv-react-row${small ? ' sm' : ''}">${MESSAGE_REACTIONS.map(r => `<button type="button" class="cv-react-btn${mineKind === r.k ? ' on' : ''}" onclick="reactActionMessage('${r.k}')" title="${r.label}" aria-label="${r.label}">${msgExtraIcon(r.k, small ? 18 : 22)}</button>`).join('')}</div>`;
        }
        function reactActionMessage(kind){
          const { convoId, msg } = msgActionTarget();
          closeMessageActionSheet();
          setMyReaction(convoId, msg, kind);
        }
        function reactChip(convoId, time, kind){
          const msg = (conversationMessages[convoId] || []).find(m => m.time === time);
          setMyReaction(convoId, msg, kind);
        }
        async function setMyReaction(convoId, msg, kind){
          const key = msgKeyOf(msg);
          if (!key) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try { reactionsMyId = reactionsMyId || await getCurrentUserId(); } catch (e) {}
          if (!reactionsMyId) return;
          const prev = (reactionsFor(convoId, msg) || {})[reactionsMyId] || null;
          const next = prev === kind ? null : kind;
          reactionSet(convoId, key, reactionsMyId, next);
          convoRerenderKeepScroll(convoId);
          let error = null;
          try {
            if (next) ({ error } = await sb.from(MESSAGE_REACTIONS_TABLE).upsert({ convo_id: convoId, message_key: key, user_id: reactionsMyId, kind: next }, { onConflict: 'convo_id,message_key,user_id' }));
            else ({ error } = await sb.from(MESSAGE_REACTIONS_TABLE).delete().eq('convo_id', convoId).eq('message_key', key).eq('user_id', reactionsMyId));
          } catch (e) { error = e; }
          if (error) {
            console.warn('Saving a reaction failed:', error);
            reactionSet(convoId, key, reactionsMyId, prev);
            convoRerenderKeepScroll(convoId);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't save your reaction. Please try again.");
          }
        }
        function convoReactionChipsHTML(convoId, m){
          if (isMsgGone(m)) return '';
          const map = reactionsFor(convoId, m);
          if (!map) return '';
          const counts = {};
          Object.keys(map).forEach(u => { counts[map[u]] = (counts[map[u]] || 0) + 1; });
          const mineKind = reactionsMyId && map[reactionsMyId];
          const chips = MESSAGE_REACTIONS.filter(r => counts[r.k]).map(r => `
            <button type="button" class="cv-react-chip${mineKind === r.k ? ' on' : ''}" onclick="event.stopPropagation();reactChip('${escapeForJsAttr(String(convoId))}',${Number(m.time)},'${r.k}')" aria-label="${r.label}, ${counts[r.k]}">${msgExtraIcon(r.k, 14, r.k === 'heart' || r.k === 'like')}${counts[r.k] > 1 ? `<span>${counts[r.k]}</span>` : ''}</button>`).join('');
          return chips ? `<div class="cv-react-chips">${chips}</div>` : '';
        }

        // "Delete for everyone" is only offered for your own messages (including shared posts)
        // sent within the last 2 days
        const DELETE_FOR_EVERYONE_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;
        function canDeleteMessageForEveryone(msg){
          if (!msg || msg.from !== 'me' || isMsgGone(msg)) return false;
          if (msg.ghost) return true;   // a file I made: deleting its card for everyone deletes the file
          const sentAt = Number(msg.time);
          if (!sentAt) return true;
          return (Date.now() - sentAt) <= DELETE_FOR_EVERYONE_WINDOW_MS;
        }

        function copyActionMessage(){
          const convoId = messageActionConvoId;
          const time = messageActionTime;
          const msgs = (convoId && conversationMessages[convoId]) || [];
          const msg = msgs.find(m => m.time === time);
          const text = (msg && msg.text) || '';
          closeMessageActionSheet();
          if (!text) return;
          const done = () => { if (typeof pushInAppNotification === 'function') pushInAppNotification('Copied', 'Message copied to your clipboard.'); };
          const fallback = () => {
            try {
              const ta = document.createElement('textarea');
              ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
              document.body.appendChild(ta); ta.select();
              document.execCommand('copy'); ta.remove(); done();
            } catch (e) {}
          };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallback);
          else fallback();
        }

        // Someone who deletes a file's card does not get it back from the file itself
        function hideFileCard(m){ (m.attachments || []).forEach(a => { if (a && a.type === 'stitch/livefile' && a.fileId) deletedForMeMessageIds.add('lg_' + a.fileId); }); }
        function deleteActionMessageForMe(){
          const convoId = messageActionConvoId;
          const time = messageActionTime;
          closeMessageActionSheet();
          if (!convoId || time == null) return;
          const msgs = conversationMessages[convoId] || [];
          const idx = msgs.findIndex(m => m.time === time);
          if (idx === -1) return;
          if (msgs[idx].id != null) deletedForMeMessageIds.add(msgs[idx].id);
          if (msgs[idx].localId) deletedForMeMessageIds.add(msgs[idx].localId);   // a group message is one row per member
          hideFileCard(msgs[idx]);
          msgs.splice(idx, 1);
          convoRerenderKeepScroll(convoId);
          convoPreviewAfterDelete(convoId, time);
          if (convoId === activeConvoId) refreshConvoPinnedBar();
          queueSaveUserState();
        }

        function deleteActionMessageForEveryone(){
          const convoId = messageActionConvoId;
          const time = messageActionTime;
          closeMessageActionSheet();
          if (!convoId || time == null) return;
          const msgs = conversationMessages[convoId] || [];
          const idx = msgs.findIndex(m => m.time === time);
          if (idx === -1) return;
          // Only the sender of a message is allowed to delete it for everyone
          if (!canDeleteMessageForEveryone(msgs[idx])) return;
          const m = msgs[idx], was = { ...m }, own = convoOwnFiles(convoId, [m]);
          const dropFiles = () => Promise.all(own.map(f => LW.trashFile(f.id, convoId).catch(() => false))).then(r => { if (r.some(x => !x)) pushInAppNotification('The file is still there', 'Open it, tap the three dots and choose Delete.'); });
          hideFileCard(m);
          const redraw = () => {
            convoRerenderKeepScroll(convoId);
            convoPreviewAfterDelete(convoId, time);
            if (convoId === activeConvoId) refreshConvoPinnedBar();
            queueSaveUserState();
          };
          const takeOut = () => { const at = msgs.indexOf(m); if (at !== -1) msgs.splice(at, 1); redraw(); };
          if (m.ghost) { takeOut(); dropFiles(); return; }
          // Never reached anyone: nothing to leave a mark for
          if (m.unsent) { takeOut(); return; }
          msgMakeGone(m);
          redraw();
          msgGoneRemote(convoId, was).then(res => {
            if (res !== 'failed' && own.length) dropFiles();
            if (res === 'gone') return;
            if (res === 'removed') { takeOut(); return; }
            Object.assign(m, was);
            redraw();
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't delete this message for everyone. Please try again.");
          });
        }
        // 'gone': both sides now see that it was deleted. 'removed': taken out completely. 'failed': still there.
        async function msgGoneRemote(convoId, m){
          const sb = getSupabaseClient();
          if (!sb || (m.id == null && !m.localId)) return 'gone';
          try {
            const { data, error } = await sb.rpc('delete_message_for_everyone', { p_convo: convoId, p_local: m.localId || null, p_id: m.localId ? null : m.id });
            if (!error) return (data > 0 || m.id == null) ? 'gone' : 'failed';
            if (!/PGRST202|42883/.test(String(error.code)) && !/could not find the function/i.test(String(error.message))) { console.warn('Deleting message for everyone failed:', error); return 'failed'; }
            // The server does not know the new way yet: remove the message completely, as before
            const q = sb.from(MESSAGES_TABLE).delete().eq('convo_id', convoId);
            const del = await (m.localId ? q.eq('local_id', m.localId) : q.eq('id', m.id));
            if (del.error) { console.warn('Deleting message for everyone failed:', del.error); return 'failed'; }
            return 'removed';
          } catch (e) { console.warn('Deleting message for everyone threw an error:', e); return 'failed'; }
        }

        // ---- Desktop multi-select delete (WhatsApp style) ----
        let msgSel = null; // { convoId, times:Set }
        const MSG_SEL_ICONS = {
          x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
          copy: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
          fwd: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l6 6-6 6"/><path d="M21 11H9a5 5 0 0 0-5 5v2"/></svg>',
          trash: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>',
          reply: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7 4 12l5 5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>',
          edit: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
          chk: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
        };
        function msgSelHas(key){
          if (!msgSel) return false;
          const sep = key.lastIndexOf('|');
          return key.slice(0, sep) === msgSel.convoId && msgSel.times.has(Number(key.slice(sep + 1)));
        }
        // Selecting messages never outlives its chat: leaving or switching chats clears it, and the
        // composer comes back (a leftover "selecting" state hid the message box and left a tick circle)
        function msgSelCleanup(){
          msgSel = null;
          const bar = document.getElementById('msg-select-bar'); if (bar) bar.remove();
          document.querySelectorAll('.msg-select-active').forEach(el => el.classList.remove('msg-select-active'));
        }
        window.msgSelCleanup = msgSelCleanup;
        function msgSelEnsureBar(){
          if (!msgSel) return;
          const wrap = document.getElementById('convo-log-wrap'); if (!wrap) return;
          if (wrap.parentElement && !wrap.parentElement.classList.contains('msg-select-active')) wrap.parentElement.classList.add('msg-select-active');
          if (!document.getElementById('msg-select-bar')) { const bar = document.createElement('div'); bar.id = 'msg-select-bar'; wrap.insertAdjacentElement('afterend', bar); msgSelUpdateBar(); }
        }
        function msgSelCheckHTML(key){
          if (msgSel && msgSel.convoId !== activeConvoId) { msgSelCleanup(); }
          if (!msgSel) return '';
          setTimeout(msgSelEnsureBar, 0);
          return `<span class="msg-sel-cb${msgSelHas(key) ? ' on' : ''}">${msgSelHas(key) ? MSG_SEL_ICONS.chk : ''}</span>`;
        }
        function msgSelRerender(){
          const log = document.getElementById('convo-log');
          if (!log || !msgSel) return;
          const top = log.scrollTop;
          log.innerHTML = convoLogHTML();
          log.scrollTop = top;
        }
        function msgSelSelected(){
          if (!msgSel) return [];
          const msgs = conversationMessages[msgSel.convoId] || [];
          return msgs.filter(m => msgSel.times.has(m.time));
        }
        function msgSelUpdateBar(){
          const bar = document.getElementById('msg-select-bar');
          if (!bar || !msgSel) return;
          const sel = msgSelSelected();
          const n = sel.length;
          const hasText = sel.some(m => m.text && m.from !== 'system' && !isMsgGone(m));
          const canFwd = n === 1 && sel[0].from !== 'system' && !isMsgGone(sel[0]);
          if (msgSelPhone()) {
            if (!n) { msgSelExit(); return; }
            const ic = (fn, icon, label, on) => on ? `<button type="button" class="msg-sel-ic" onclick="${fn}" title="${label}" aria-label="${label}">${icon}</button>` : '';
            const rows = msgSelRows();
            bar.innerHTML = `
              <button type="button" class="msg-sel-ic" onclick="msgSelExit()" title="Cancel" aria-label="Cancel">${IconBold('back', 'w-5 h-5')}</button>
              <span class="msg-sel-count" aria-label="${n} selected">${n}</span>
              <span style="flex:1"></span>
              ${ic('msgSelReply()', MSG_SEL_ICONS.reply, 'Reply', n === 1 && msgSelCanReply(sel[0]))}
              ${ic('msgSelEdit()', MSG_SEL_ICONS.edit, 'Edit', n === 1 && canEditMessage(sel[0]))}
              ${ic('msgSelAskDelete()', MSG_SEL_ICONS.trash, 'Delete', true)}
              ${ic('msgSelForward()', MSG_SEL_ICONS.fwd, 'Forward', canFwd)}
              ${ic('msgSelMore(this)', '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>', 'More', rows.length > 0)}`;
            return;
          }
          bar.innerHTML = `
            <button type="button" class="msg-sel-ic" onclick="msgSelExit()" title="Cancel" aria-label="Cancel">${MSG_SEL_ICONS.x}</button>
            <span class="msg-sel-count">${n} selected</span>
            <span style="flex:1"></span>
            ${canFwd ? `<button type="button" class="msg-sel-ic" onclick="msgSelReply()" title="Reply" aria-label="Reply">${MSG_SEL_ICONS.reply}</button>` : ''}
            ${(n === 1 && canEditMessage(sel[0])) ? `<button type="button" class="msg-sel-ic" onclick="msgSelEdit()" title="Edit" aria-label="Edit">${MSG_SEL_ICONS.edit}</button>` : ''}
            <button type="button" class="msg-sel-ic" ${hasText ? '' : 'disabled'} onclick="msgSelCopy()" title="Copy" aria-label="Copy">${MSG_SEL_ICONS.copy}</button>
            <button type="button" class="msg-sel-ic" ${canFwd ? '' : 'disabled'} onclick="msgSelForward()" title="Forward" aria-label="Forward">${MSG_SEL_ICONS.fwd}</button>
            <button type="button" class="msg-sel-ic msg-sel-del" ${n ? '' : 'disabled'} onclick="msgSelAskDelete()" title="Delete" aria-label="Delete">${MSG_SEL_ICONS.trash}</button>`;
        }
        // ---- Phones: the selection bar sits over the chat header, like WhatsApp. The most used actions are icons,
        // the rest (copy, edit, pin, info...) are in its three-dots drop menu. ----
        function msgSelPhone(){ return window.innerWidth < 1100; }
        function msgSelCanReply(m){ return !isMsgGone(m) && (m.from !== 'system' || /(voice|video) call/i.test(String(m.text || ''))); }
        // Point the single-message actions at the selected message while fn runs
        function msgSelWith(m, fn){ messageActionConvoId = msgSel.convoId; messageActionTime = m.time; return fn(); }
        function msgSelRows(){
          const sel = msgSelSelected();
          if (!sel.length) return [];
          if (sel.length > 1) return sel.some(m => m.text && m.from !== 'system' && !isMsgGone(m)) ? [{ label: 'Copy', icon: 'copy', many: true }] : [];
          const rows = msgSelWith(sel[0], () => messageMenuRows(sel[0]));
          messageActionConvoId = null; messageActionTime = null;
          return rows.filter(r => !/^(reply|forward|select|trash|edit)$/.test(r.icon) || r.fn === 'msgMenuReplyPrivately()');
        }
        function msgSelMore(btn){
          if (sxMenuClose()) return;
          const sel = msgSelSelected();
          sxMenu(btn, msgSelRows().map(r => [msgMenuIconSvg(r.icon), r.label, () => {
            if (r.many) { msgSelCopy(); return; }
            const m = sel[0], convoId = msgSel && msgSel.convoId, fn = window[r.fn.replace('()', '')];
            if (!m || !convoId || typeof fn !== 'function') return;
            msgSelExit();
            messageActionConvoId = convoId; messageActionTime = m.time;
            fn();
          }, r.danger ? 'red' : '']));
        }
        function msgSelStartFromMenu(){
          const convoId = messageActionConvoId, time = messageActionTime;
          closeMessageActionSheet();
          if (!convoId || time == null) return;
          msgSel = { convoId, times: new Set([time]) };
          const log = document.getElementById('convo-log');
          const wrap = document.getElementById('convo-log-wrap');
          if (!log || !wrap) { msgSel = null; return; }
          const host = wrap.parentElement;
          host.classList.add('msg-select-active');
          let bar = document.getElementById('msg-select-bar');
          if (!bar) {
            bar = document.createElement('div');
            bar.id = 'msg-select-bar';
            wrap.insertAdjacentElement('afterend', bar);
          }
          msgSelRerender();
          msgSelUpdateBar();
        }
        function msgSelExit(){
          if (!msgSel) return;
          msgSel = null;
          const bar = document.getElementById('msg-select-bar');
          if (bar) bar.remove();
          const host = document.getElementById('convo-log-wrap');
          if (host && host.parentElement) host.parentElement.classList.remove('msg-select-active');
          closeMsgSelDialog();
          msgSelRerenderPlain();
        }
        function msgSelRerenderPlain(){
          const log = document.getElementById('convo-log');
          if (!log) return;
          const top = log.scrollTop;
          log.innerHTML = convoLogHTML();
          log.scrollTop = top;
        }
        function msgSelToggle(key){
          if (!msgSel) return;
          const sep = key.lastIndexOf('|');
          const time = Number(key.slice(sep + 1));
          if (msgSel.times.has(time)) msgSel.times.delete(time); else msgSel.times.add(time);
          const row = document.querySelector('[data-cv-key="' + key.replace(/"/g, '') + '"]');
          if (row) {
            const on = msgSel.times.has(time);
            row.classList.toggle('msg-sel-on', on);
            const cb = row.querySelector('.msg-sel-cb');
            if (cb) { cb.classList.toggle('on', on); cb.innerHTML = on ? MSG_SEL_ICONS.chk : ''; }
          }
          msgSelUpdateBar();
        }
        document.addEventListener('click', function(e){
          if (!msgSel) return;
          const row = e.target && e.target.closest && e.target.closest('[data-cv-key]');
          if (!row) return;
          e.stopPropagation(); e.preventDefault();
          if (longPressFired) { longPressFired = false; return; }   // lifting the finger after the hold is not a second tap
          msgSelToggle(row.getAttribute('data-cv-key'));
        }, true);
        // Long-press / right-click menus are off while selecting
        document.addEventListener('mousedown', function(e){
          if (msgSel && e.target && e.target.closest && e.target.closest('[data-cv-key]')) endPress();
        }, true);
        document.addEventListener('keydown', function(e){
          if (e.key === 'Escape' && msgSel) { if (document.getElementById('msg-select-dialog')) closeMsgSelDialog(); else msgSelExit(); }
        });
        function msgSelCopy(){
          const text = msgSelSelected().filter(m => m.text && m.from !== 'system' && !isMsgGone(m)).map(m => meetingChatParse(m.text).body).filter(Boolean).join('\n');
          if (!text) return;
          const done = () => { if (typeof pushInAppNotification === 'function') pushInAppNotification('Copied', 'Messages copied to your clipboard.'); };
          const fallback = () => { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (e) {} };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallback); else fallback();
          msgSelExit();
        }
        function msgSelForward(){
          const sel = msgSelSelected();
          if (sel.length !== 1) return;
          messageActionConvoId = msgSel.convoId; messageActionTime = sel[0].time;
          msgSelExit();
          openForwardMessagePicker();
        }
        // ---- Deleting: one small box, one tap, done (like WhatsApp) ----
        let msgDelTarget = null; // { convoId, times }
        function closeMsgSelDialog(){
          msgDelTarget = null;
          const d = document.getElementById('msg-select-dialog');
          if (d) d.remove();
        }
        function msgSelAskDelete(){
          const sel = msgSelSelected();
          if (sel.length) msgAskDelete(msgSel.convoId, sel);
        }
        function msgMenuAskDelete(){
          const { convoId, msg } = msgActionTarget();
          const everyone = !!msg && canDeleteMessageForEveryone(msg);
          closeMessageActionSheet();
          if (convoId && msg) msgAskDelete(convoId, [msg], everyone);
        }
        // The live files I made in this chat whose cards are in these messages: they go when their card is deleted for everyone
        function convoOwnFiles(convoId, list){
          const ids = [];
          list.forEach(m => { if (m && m.from === 'me') (m.attachments || []).forEach(a => { if (a && a.type === 'stitch/livefile' && a.fileId && (m.ghost || m.localId === 'lf_' + a.fileId || (window.LW && LW.mineIn && LW.mineIn(a.fileId, convoId)))) ids.push({ id: a.fileId, kind: a.kind }); }); });
          return ids;
        }
        function msgAskDelete(convoId, sel, canAll){
          const everyone = canAll === undefined ? sel.every(m => canDeleteMessageForEveryone(m)) : canAll;
          const only = convoId === 'stittch-tutor';   // nobody else is in the chat with Festus
          const n = sel.length, own = everyone && !only ? convoOwnFiles(convoId, sel) : [];
          closeMsgSelDialog();
          msgDelTarget = { convoId, times: sel.map(m => m.time) };
          const d = document.createElement('div');
          d.id = 'msg-select-dialog';
          d.innerHTML = `
            <div class="msg-sel-scrim" onclick="closeMsgSelDialog()"></div>
            <div class="msg-del" role="dialog" aria-modal="true" aria-labelledby="msg-del-t">
              <div class="msg-del-t" id="msg-del-t">${n === 1 ? 'Delete message?' : `Delete ${n} messages?`}${own.length ? `<small>Delete for everyone also deletes the ${own.length > 1 ? 'files' : ({ sheet: 'spreadsheet', slides: 'slides' }[own[0].kind] || 'document')}.</small>` : ''}</div>
              ${everyone && !only ? `<button type="button" onclick="msgSelDelete(true)">Delete for everyone</button>` : ''}
              <button type="button" onclick="msgSelDelete(false)">${only ? 'Delete' : 'Delete for me'}</button>
              <button type="button" onclick="closeMsgSelDialog()">Cancel</button>
            </div>`;
          document.body.appendChild(d);
        }
        function msgSelDelete(forEveryone){
          const t = msgDelTarget;
          closeMsgSelDialog();
          if (!t) return;
          msgSelExit();
          t.times.forEach(time => {
            messageActionConvoId = t.convoId; messageActionTime = time;
            if (forEveryone) deleteActionMessageForEveryone(); else deleteActionMessageForMe();
          });
        }

        // ---- Forward message to another contact/collaboration ----
        let forwardMessageSource = null;

        function openForwardMessagePicker(){
          if (!messageActionConvoId || messageActionTime == null) { closeMessageActionSheet(); return; }
          forwardMessageSource = { convoId: messageActionConvoId, time: messageActionTime };
          closeMessageActionSheet();
          openOverlay('forwardMessage');
        }

        function closeForwardMessagePicker(){
          forwardMessageSource = null;
          closeOverlay();
        }

        // Anyone you can already message -- your contacts and collaborations, not pending requests
        function forwardMessageTargets(){
          return [...primaryConvos, ...collabConvos];
        }

        // Legacy previews start with an emoji (photo, video, voice, file). Show a proper icon instead.
        // Older call entries were saved as "Video call · Cancelled"; show them with a comma (no dot separators)
        function noDotSep(t){ return String(t == null ? '' : t).replace(/^((?:Video|Voice) call) \u00b7 (.+)$/i, function(_, a, b){ return a + ', ' + (/^\d/.test(b) ? b : b.toLowerCase()); }); }
        function previewWithIconHTML(text){
          const t = noDotSep(text);
          const m = /^(\u{1F4C4}|\u{1F4F7}|\u{1F4F9}|\u{1F3A5}|\u{1F39E}\uFE0F?|\u{1F3A4}|\u{1F4CE}|\u{1F4DE})\s*([\s\S]*)$/u.exec(t);
          if (!m) return escapeHtml(t);
          const name = m[1] === '\u{1F4C4}' ? 'file' : m[1] === '\u{1F4F7}' ? 'camera' : (m[1] === '\u{1F3A4}' ? 'mic' : (m[1] === '\u{1F4CE}' ? 'paperclip' : (m[1] === '\u{1F4DE}' ? 'phoneOutline' : 'video')));
          return `<span style="display:inline-flex;align-items:center;gap:5px;max-width:100%;vertical-align:middle;"><span style="display:inline-flex;flex-shrink:0;">${Icon(name,'w-3.5 h-3.5')}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;">${escapeHtml(m[2])}</span></span>`;
        }

        function forwardMessagePreviewText(msg){
          if (!msg) return '';
          if (msg.text) return escapeHtml(msg.text.length > 80 ? msg.text.slice(0, 80) + '...' : msg.text);
          if (msg.voice) return previewWithIconHTML('\u{1F3A4} Voice message');
          if (msg.attachments && msg.attachments.length) {
            const a = msg.attachments[0];
            return a.type && a.type.startsWith('image/') ? previewWithIconHTML('\u{1F4F7} Photo') : previewWithIconHTML('\u{1F4CE} ' + (a.name || 'Attachment'));
          }
          return 'Message';
        }

        function forwardMessageHTML(){
          const src = forwardMessageSource;
          const msgs = (src && conversationMessages[src.convoId]) || [];
          const msg = msgs.find(m => m.time === src.time);
          const targets = forwardMessageTargets();
          return `
            <div class="px-5 pb-3 flex-shrink-0 border-b border-gray-100" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center gap-4">
                <button onclick="closeForwardMessagePicker()" class="flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-lg font-display truncate grad-text">Forward message</div>
                </div>
              </div>
            </div>
            ${msg ? `<div class="hdr-sub px-5 pt-3 text-xs text-gray-400 truncate">${escapeHtml(forwardMessagePreviewText(msg))}</div>` : ''}
            <div class="flex-1 overflow-y-auto px-5">
              <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-4 pb-1">Send to</div>
              <div class="divide-y divide-gray-100 pb-6">
                ${targets.length ? targets.map(c => `
                  <button onclick="forwardMessageTo('${c.id}')" class="w-full flex items-center gap-3 py-3 text-left">
                    <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[15px] text-gray-900 truncate">${escapeHtml(c.name)}</div>
                    </div>
                  </button>`).join('') : `<div class="py-8 text-center text-gray-400 text-sm">No contacts to forward to yet.</div>`}
              </div>
            </div>`;
        }

        async function forwardMessageTo(targetConvoId){
          const src = forwardMessageSource;
          forwardMessageSource = null;
          if (!src) { closeOverlay(); return; }
          const msgs = conversationMessages[src.convoId] || [];
          const msg = msgs.find(m => m.time === src.time);
          closeOverlay();
          if (!msg || !conversationMessages[targetConvoId]) return;

          const text = msg.text || '';
          const attachments = Array.isArray(msg.attachments)
            ? msg.attachments.filter(a => !(a && a.type === 'stitch/work')).map(a => a && a.type === 'stitch/livefile'
                ? ({ type: 'stitch/livefile', name: a.name, fileId: a.fileId, kind: a.kind })
                : ({ name: a.name, type: a.type, url: a.url, dataUrl: a.dataUrl, size: a.size || 0 }))
            : [];
          // A forwarded live file stays live: the chat it goes to gets access to the same file
          const liveAtts = attachments.filter(a => a.type === 'stitch/livefile' && a.fileId);
          if (liveAtts.length && window.LW && LW.shareTo) {
            for (const a of liveAtts) {
              const ok = await LW.shareTo(a.fileId, targetConvoId);
              if (!ok) { openAppAlertModal("Only people who can edit this file can share it to another chat. Ask whoever made it to share it, or to let you edit."); return; }
            }
          }
          // A voice note's local echo can still be sitting on a "data:" URI while it's uploading
          const voice = (msg.voice && msg.voice.src && !String(msg.voice.src).startsWith('data:')) ? msg.voice : null;
          if (!text && !attachments.length && !voice) {
            openAppAlertModal("This message can't be forwarded yet -- please try again in a moment.");
            return;
          }

          const localId = 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          const newMessage = { from: 'me', text, attachments, voice: voice || undefined, time: Date.now(), read: false, localId };
          conversationMessages[targetConvoId].push(newMessage);
          queueSaveUserState();
          refreshConvoLogIfOpen(targetConvoId);
          const plainPreview = meetingChatParse(text).body ? text : (voice ? '🎤 Voice message' : (attachments.length ? (attachments[0].type === 'stitch/livefile' && window.LW ? LW.previewText(attachments[0]) : attachments[0].type && attachments[0].type.startsWith('image/') ? '📷 Photo' : `📎 ${attachments[0].name || 'Attachment'}`) : 'Message'));
          updateConvoPreview(targetConvoId, plainPreview);
          renderInboxTab();

          const meta = convoMeta[targetConvoId];
          if (meta && meta.otherUserId) {
            const id = await sendMessageRemote(targetConvoId, meta.otherUserId, text, voice ? voice.src : null, voice ? voice.duration : null, attachments, localId);
            if (id) { newMessage.id = id; delete newMessage.unsent; refreshConvoLogIfOpen(targetConvoId); }
            else { newMessage.unsent = true; refreshConvoLogIfOpen(targetConvoId); queueSaveUserState(); }
          } else if (meta && meta.icon === 'users' && Array.isArray(meta.members)) {
            const recipients = meta.members.filter(m => !m.mine && m.otherUserId);
            const results = await Promise.all(recipients.map(m =>
              sendMessageRemote(targetConvoId, m.otherUserId, text, voice ? voice.src : null, voice ? voice.duration : null, attachments, localId)
            ));
            const failedCount = results.filter(id => !id).length;
            if (failedCount > 0) {
              pushInAppNotification(
                'Message may not have sent',
                failedCount === recipients.length
                  ? "This message didn't sync to anyone else in the collaboration. Check your connection and try again."
                  : `This message didn't reach ${failedCount} of ${recipients.length} member${recipients.length === 1 ? '' : 's'}.`
              );
            }
          }
        }

        // ---- Media attachment rendering in bubbles ----
        function voiceNoteSeed(str){
          let h = 0;
          for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
          return h % 1000;
        }

        function voiceWaveBarsHTML(seed, count, barColor){
          let bars = '';
          for (let i = 0; i < count; i++){
            const n = Math.abs(Math.sin(seed + i * 12.9898) * 43758.5453);
            const frac = n - Math.floor(n);
            const h = 5 + Math.round(frac * 13); // 5-18px tall
            // flex:1 (not a fixed px width) so the bars stretch to fill however much space the wave
            // column ends up with
            bars += `<div style="flex:none;width:2px;height:${h}px;border-radius:1px;background:${barColor};"></div>`;
          }
          return bars;
        }

        function convoVoiceNoteHTML(voice, mine, m, metaHTML, quoteHTML){
          const uid = 'voice-' + Math.random().toString(36).slice(2, 9);
          // Sent notes echo the outgoing text-bubble treatment
          const bubbleBg = mine ? 'var(--sent-bubble)' : 'var(--vn-them)';
          const subColor = mine ? 'var(--sent-sub)' : '#6b7280';
          const waveBg = mine ? 'var(--sent-wave)' : '#d1d5db';
          const waveFg = mine ? 'var(--sent-ink)' : NAVY;
          const playBtnBg = mine ? 'var(--sent-soft)' : '#ffffff';
          const playBtnColor = mine ? 'var(--sent-ink)' : NAVY;
          const markPlayedCall = (!mine && m && m.id != null) ? `markVoiceMessageAsPlayed('${activeConvoId}','${m.id}');` : '';

          const barCount = 34;
          const seed = voiceNoteSeed(String((m && (m.localId || m.time)) || voice.src || uid));
          const bgBars = voiceWaveBarsHTML(seed, barCount, waveBg);
          const fgBars = voiceWaveBarsHTML(seed, barCount, waveFg);

          // Explicit options button: a custom player still needs its own long-press affordance.
          const pressKey = (m && m.time != null) ? `${activeConvoId}|${m.time}` : '';
          const optionsBtn = pressKey ? `<button type="button" onclick="event.stopPropagation(); messageLongPress('${pressKey}')" class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style="color:${subColor};" aria-label="Message options">${Icon('dots','w-3.5 h-3.5')}</button>` : '';

          // Who spoke: their picture with a small mic, on the outer side of the bubble
          const who = convoVoiceWho(m, mine);
          const face = `<span class="vn-face"><span class="vn-pic ${who.bg}">${avatarMediaHTML(who.photo, 'user', 'w-5 h-5', who.name)}</span><svg class="vn-mic" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 14.5a3.5 3.5 0 0 0 3.5-3.5V5.5a3.5 3.5 0 0 0-7 0V11a3.5 3.5 0 0 0 3.5 3.5Z"/><path d="M18 11a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.92V19H9.5a1 1 0 1 0 0 2h5a1 1 0 1 0 0-2H13v-2.08A6 6 0 0 0 18 11Z"/></svg></span>`;
          return `
            <div class="vn-bub ${mine ? 'mine' : 'theirs'}" id="voicewrap-${uid}" style="background:${bubbleBg};--vn-bg:${bubbleBg};">
              ${quoteHTML || ''}
              <div class="vn-row">
                ${mine ? face : ''}
                <button type="button" onclick="event.stopPropagation(); toggleVoiceNotePlayback('${uid}')" id="playbtn-${uid}" class="vn-play" style="color:${playBtnColor};" aria-label="Play voice note">${Icon('play','w-6 h-6')}</button>
                <div class="vn-main">
                  <div class="vn-wave" onclick="event.stopPropagation(); seekVoiceNote(event, '${uid}')">
                    <div class="absolute inset-0 flex items-center" style="justify-content:space-between;">${bgBars}</div>
                    <div id="wavefg-${uid}" class="absolute inset-0 flex items-center" style="justify-content:space-between;clip-path:inset(0 100% 0 0);">${fgBars}</div>
                    <i id="wavedot-${uid}" class="vn-dot"></i>
                  </div>
                  <div class="vn-foot" style="color:${subColor};"><span id="dur-${uid}">${formatCallTime(voice.duration)}</span>${metaHTML || ''}</div>
                </div>
                ${mine ? '' : face}
              </div>
              <audio id="${uid}" class="convo-voice-audio" preload="none" src="${escapeHtml(voice.src)}" style="display:none;"
                onplay="onVoiceNotePlay('${uid}'); ${markPlayedCall}"
                onpause="onVoiceNotePause('${uid}')"
                onended="onVoiceNoteEnded('${uid}')"
                ontimeupdate="onVoiceNoteTimeUpdate('${uid}', ${voice.duration || 0})"
                onerror="voiceNoteLoadError('${uid}')"
              ></audio>
            </div>`;
        }

        function convoVoiceWho(m, mine){
          const meta = convoMeta[activeConvoId] || {};
          if (mine) { const p = (typeof profileData !== 'undefined' && profileData) || {}; return { photo: typeof photoIsReady !== 'function' || photoIsReady(p.photo) ? p.photo : null, name: avMe() || 'Me', bg: 'bg-blue-50' }; }
          const mem = meta.icon === 'users' && m ? (meta.members || []).find(x => x.otherUserId && x.otherUserId === m.fromUser) : null;
          return { photo: (mem || (meta.icon === 'users' ? {} : meta)).photo || null, name: (mem || meta).name || 'Member', bg: (mem || meta).avatarBg || 'bg-blue-50' };
        }

        function toggleVoiceNotePlayback(uid){
          const audio = document.getElementById(uid);
          if (!audio) return;
          if (audio.paused){
            document.querySelectorAll('audio.convo-voice-audio').forEach(a => { if (a.id !== uid && !a.paused) a.pause(); });
            audio.play().catch(()=>{});
          } else {
            audio.pause();
          }
        }

        function onVoiceNotePlay(uid){
          const btn = document.getElementById('playbtn-' + uid);
          if (btn) btn.innerHTML = Icon('pause', 'w-6 h-6');
          const wrap = document.getElementById('voicewrap-' + uid); if (wrap) wrap.classList.add('on');
        }

        function onVoiceNotePause(uid){
          const btn = document.getElementById('playbtn-' + uid);
          if (btn) btn.innerHTML = Icon('play', 'w-6 h-6');
        }

        function onVoiceNoteEnded(uid){
          onVoiceNotePause(uid);
          const fg = document.getElementById('wavefg-' + uid);
          if (fg) fg.style.clipPath = 'inset(0 100% 0 0)';
          const dot = document.getElementById('wavedot-' + uid); if (dot) dot.style.left = '0%';
          const audio = document.getElementById(uid);
          const durEl = document.getElementById('dur-' + uid);
          if (durEl) durEl.textContent = formatCallTime(audio && isFinite(audio.duration) ? audio.duration : 0);
        }

        function onVoiceNoteTimeUpdate(uid, fallbackDuration){
          const audio = document.getElementById(uid);
          if (!audio) return;
          const dur = (audio.duration && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : fallbackDuration;
          const fg = document.getElementById('wavefg-' + uid);
          if (fg && dur > 0) {
            const pct = Math.min(100, (audio.currentTime / dur) * 100);
            fg.style.clipPath = `inset(0 ${100 - pct}% 0 0)`; // reveal the played bars from the left, whatever width the wave column happens to be
            const dot = document.getElementById('wavedot-' + uid); if (dot) dot.style.left = pct + '%';
          }
          const durEl = document.getElementById('dur-' + uid);
          if (durEl) durEl.textContent = formatCallTime(Math.max(0, dur - audio.currentTime)); // formatCallTime floors internally, so this always reads whole seconds
        }

        function seekVoiceNote(evt, uid){
          const audio = document.getElementById(uid);
          if (!audio) return;
          const rect = evt.currentTarget.getBoundingClientRect();
          const ratio = Math.min(1, Math.max(0, (evt.clientX - rect.left) / rect.width));
          const dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : 0;
          if (dur > 0) audio.currentTime = ratio * dur;
        }

        function voiceNoteLoadError(uid){
          const wrap = document.getElementById('voicewrap-' + uid);
          if (wrap) wrap.innerHTML = '<span class="text-xs italic text-gray-400">Couldn\'t load voice note</span>';
        }

        // A shared post goes as one tappable card with its caption, so they can open the post.
        // Challenge invites are a card too and open the challenge straight away.
        function convoSharedChallengeAttachmentsHTML(items, mine){
          if (!items || !items.length) return '';
          return `
            <div class="flex flex-col gap-1.5">
              ${items.map(ch => `
                <button type="button" onclick="openChallengeFromChat('${escapeHtml(ch.code)}')" class="block text-left overflow-hidden" style="max-width:240px;width:100%;border-radius:16px;background:linear-gradient(135deg,${NAVY},${ROYAL});color:#fff;padding:12px 14px;">
                  <div class="text-[11px] font-semibold" style="opacity:.8;">${mine ? 'You invited them to a challenge' : (ch.fromName ? escapeHtml(ch.fromName) + ' challenged you' : 'Challenge invite')}</div>
                  <div class="font-display" style="font-size:1.15rem;font-weight:800;letter-spacing:.08em;margin-top:2px;">${escapeHtml(ch.code)}</div>
                  <div class="text-[11px]" style="opacity:.8;margin-top:2px;">${ch.timePerQ ? (ch.timePerQ === 'No limit' ? 'No time limit' : escapeHtml(ch.timePerQ) + ' per question') : 'Head-to-head'}</div>
                  <div class="text-[11px] font-semibold" style="margin-top:8px;background:rgba(255,255,255,.18);border-radius:999px;padding:6px 12px;text-align:center;">${mine ? 'Waiting for your friend' : 'Tap to join'}</div>
                </button>`).join('')}
            </div>`;
        }

        function convoSharedPostAttachmentsHTML(items, mine){
          if (!items || !items.length) return '';
          return `
            <div class="flex flex-col gap-1.5">
              ${items.map(sp => sp.oppId != null ? `
                <button type="button" onclick="openSharedOppFromChat('${escapeHtml(sp.oppId)}')" class="block text-left overflow-hidden bg-white" style="max-width:230px;width:100%;border-radius:16px;border:1px solid rgba(0,0,0,0.08);">
                  ${sp.thumbnail ? `<img src="${escapeHtml(sp.thumbnail)}" alt="" onerror="this.remove()" style="width:100%;height:130px;object-fit:cover;display:block;">` : ''}
                  <div style="padding:9px 12px 11px;">
                    <div class="text-gray-800" style="font-size:13.5px;font-weight:600;line-height:1.3;">${escapeHtml(sp.title || 'Opportunity')}</div>
                    ${sp.authorName ? `<div class="text-[11px] text-gray-500 mt-0.5">${escapeHtml(sp.authorName)}</div>` : ''}
                    ${sp.caption ? `<div class="text-gray-700 mt-1" style="font-size:12px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(sp.caption)}</div>` : ''}
                    <div class="text-[11px] text-gray-400 mt-1">Tap to view</div>
                  </div>
                </button>` : `
                <button type="button" onclick="openSharedPostFromChat(${escapeHtml(JSON.stringify(sp.postId))})" class="block text-left overflow-hidden bg-white" style="max-width:230px;width:100%;border-radius:16px;border:1px solid rgba(0,0,0,0.08);">
                  ${sp.thumbnail ? `<img src="${escapeHtml(sp.thumbnail)}" alt="" onerror="this.outerHTML='<div class=&quot;sp-media-fallback&quot; aria-hidden=&quot;true&quot;></div>'" style="width:100%;height:140px;object-fit:cover;display:block;">` : ''}
                  <div style="padding:8px 12px 10px;">
                    <div class="text-[11px] font-semibold" style="color:${ROYAL};">${sp.tagged ? (mine ? `You tagged &ldquo;${escapeHtml(sp.taggedName || 'them')}&rdquo;` : `${escapeHtml(sp.authorName || 'Stittch member')} tagged you`) : `${escapeHtml(sp.authorName || 'Stittch member')}'s post`}</div>
                    ${sp.caption ? `<div class="text-[11px] text-gray-700 mt-0.5" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(sp.caption)}</div>` : ''}
                    <div class="text-[10.5px] text-gray-400 mt-1">Tap to view post</div>
                  </div>
                </button>`).join('')}
            </div>`;
        }

        // A glimpse reply is one bubble, like a WhatsApp status reply: the quoted glimpse on top,
        // reply text underneath. The glimpse owner sees it the same, with "You" on the quote.
        function convoGlimpseBubbleHTML(items, m, mine, filesHTML){
          const isShare = /^Shared a glimpse:/i.test(m.text || '');
          const quotes = items.map(g => {
            const idx = convoGlimpseCards.push(g) - 1;
            const ownerName = g.authorName ? escapeHtml(g.authorName) : 'Glimpse';
            const who = isShare ? (mine ? 'You' : ownerName) : (mine ? ownerName : 'You');
            const capText = g.caption ? escapeHtml(String(g.caption).slice(0, 60)) : '';
            let thumb = '';
            if (g.thumbnail) thumb = `<img src="${escapeHtml(g.thumbnail)}" alt="" class="gq-thumb" draggable="false">`;
            else if (g.mediaType === 'video' && g.mediaUrl) thumb = `<video src="${escapeHtml(g.mediaUrl)}#t=0.1" class="gq-thumb" muted playsinline preload="metadata" style="pointer-events:none;"></video>`;
            else if (g.mediaUrl) thumb = `<img src="${escapeHtml(g.mediaUrl)}" alt="" class="gq-thumb" draggable="false">`;
            else thumb = `<div class="gq-thumb gq-thumb-text bg-${escapeHtml(g.bg || 'brand')}"></div>`;
            return `<div class="gq-quote${cgvIsExpired(g) ? ' gq-expired' : ''}" data-gidx="${idx}" role="button" tabindex="0" onclick="openGlimpseCardViewer(${idx})"><div class="gq-info"><div class="gq-name">${who === 'You' ? 'Your Glimpse' : who + ' \u00b7 Glimpse'}</div>${capText ? `<div class="gq-desc"><span>${capText}</span></div>` : ''}</div>${thumb}</div>`;
          }).join('');
          const body = (m.text && !isShare) ? `<div class="gq-body">${linkifyChatText(m.text)}</div>` : '';
          const radius = mine ? '20px 20px 0 20px' : '20px 20px 20px 0';
          convoCheckExpiredSoon();
          return `<div class="gq-bubble ${mine ? 'gq-mine' : 'gq-theirs'}" style="border-radius:${radius};">${filesHTML || ''}${quotes}${body}</div>`;
        }

        // The small glimpse thumbnail that travels with a reply to a glimpse
        // Glimpse cards currently on screen, so a tap can open the right one in the viewer
        let convoGlimpseCards = [];
        function convoGlimpseReplyAttachmentsHTML(items, mine){
          if (!items || !items.length) return '';
          return items.map(g => {
            const label = mine ? `You replied to ${escapeHtml(g.authorName ? g.authorName + "'s" : 'a')} glimpse` : 'Replied to your glimpse';
            const idx = convoGlimpseCards.push(g) - 1;
            let media;
            if (g.thumbnail) media = `<img src="${escapeHtml(g.thumbnail)}" alt="" class="grc-media" draggable="false">`;
            else if (g.mediaType === 'video' && g.mediaUrl) media = `<video src="${escapeHtml(g.mediaUrl)}#t=0.1" class="grc-media" muted playsinline preload="metadata" style="pointer-events:none;"></video>`;
            else if (g.mediaUrl) media = `<img src="${escapeHtml(g.mediaUrl)}" alt="" class="grc-media" draggable="false">`;
            else media = `<div class="grc-text bg-${escapeHtml(g.bg || 'brand')}">${escapeHtml((g.caption || '').slice(0, 90))}</div>`;
            const hasMedia = g.thumbnail || g.mediaUrl;
            const cap = (hasMedia && g.caption) ? `<div class="grc-cap">${escapeHtml(g.caption)}</div>` : '';
            return `<div class="glimpse-reply-card${cgvIsExpired(g) ? ' gq-expired' : ''}" data-gidx="${idx}" role="button" tabindex="0" style="cursor:pointer;" onclick="openGlimpseCardViewer(${idx})"><div class="grc-label">${label}</div>${media}${cap}</div>`;
          }).join('');
        }

        // Tap a glimpse card in a chat to see the glimpse full screen (drag down slowly to close)
        function closeGlimpseCardViewer(fromPopState){
          try { if (typeof cgvClear === 'function') cgvClear(); } catch (e) {}
          cgvState = null;
          const modal = document.getElementById('convoGlimpseViewerModal');
          if (!modal) return;
          const v = modal.querySelector('video'); if (v) { try { v.pause(); } catch (e) {} }
          modal.remove();
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }
        function openGlimpseCardViewerPlain(idx){
          const g = convoGlimpseCards[idx];
          if (!g) return;
          closeGlimpseCardViewer();
          const modal = document.createElement('div');
          modal.id = 'convoGlimpseViewerModal';
          modal.className = 'fixed inset-0 z-50 flex flex-col';
          const light = !g.mediaUrl && !g.thumbnail && g.bg === 'light';
          const fg = light ? '#0a2540' : '#ffffff';
          const bgCss = (g.mediaUrl || g.thumbnail) ? '#000' : (g.bg === 'light' ? '#ffffff' : g.bg === 'dark' ? '#000000' : `linear-gradient(135deg, ${NAVY}, ${ROYAL})`);
          modal.style.background = bgCss;
          modal.style.color = fg;
          let body;
          if (g.mediaType === 'video' && g.mediaUrl) {
            body = `<video src="${escapeHtml(g.mediaUrl)}" ${g.thumbnail ? `poster="${escapeHtml(g.thumbnail)}"` : ''} class="max-w-full max-h-full" autoplay controls playsinline ontimeupdate="if(this.currentTime>=60){this.pause();this.currentTime=0;}" style="max-width:100%;max-height:100%;"></video>`;
          } else if (g.mediaUrl || g.thumbnail) {
            body = `<img src="${escapeHtml(g.mediaUrl || g.thumbnail)}" alt="" draggable="false" style="max-width:100%;max-height:100%;object-fit:contain;">`;
          } else {
            body = `<div class="px-8 text-center text-lg font-medium" style="color:${fg};">${escapeHtml(g.caption || '')}</div>`;
          }
          modal.innerHTML = `
            <div id="convo-glimpse-viewer-screen" class="flex flex-col h-full w-full" style="background:${bgCss};"
                 ontouchstart="glimpsePullStart(event,{screenId:'convo-glimpse-viewer-screen',onClose:closeGlimpseCardViewer})" ontouchmove="glimpsePullMove(event)" ontouchend="glimpsePullEnd(event)" ontouchcancel="glimpsePullEnd(event)">
              <div class="flex items-center gap-3 px-4 flex-shrink-0" style="padding-top:calc(env(safe-area-inset-top, 12px) + 12px);padding-bottom:10px;z-index:2;">
                <button onclick="closeGlimpseCardViewer()" aria-label="Back" class="w-9 h-9 flex items-center justify-center" style="color:${fg};">${IconBold('back','w-5 h-5')}</button>
                <div class="min-w-0 flex-1">
                  <div class="text-sm font-semibold truncate">${escapeHtml(g.authorName ? g.authorName + "'s glimpse" : 'Glimpse')}</div>
                </div>
              </div>
              <div class="flex-1 flex items-center justify-center overflow-hidden min-h-0">${body}</div>
              ${(g.caption && (g.mediaUrl || g.thumbnail)) ? `<div class="px-6 py-4 text-sm text-white text-center" style="background:linear-gradient(to top, rgba(0,0,0,0.55), transparent);padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 16px);">${escapeHtml(g.caption)}</div>` : '<div style="height:calc(env(safe-area-inset-bottom, 0px) + 16px);"></div>'}
            </div>`;
          document.body.appendChild(modal);
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeGlimpseCardViewer(fromPopState));
        }

        // Opens the person's glimpses like the normal glimpse viewer (progress bars, tap to move, all of
        // their glimpses), starting at the one that was tapped. Falls back to the single-glimpse view.
        let cgvTimer = null, cgvState = null;
        function cgvFind(g){
          try {
            const list = (typeof stories !== 'undefined' && stories) ? stories : [];
            const norm = u => String(u || '').split('?')[0];
            for (const s of list) {
              const items = (s.items && s.items.length) ? s.items : [];
              const i = items.findIndex(it => g.mediaUrl && it.mediaUrl && norm(it.mediaUrl) === norm(g.mediaUrl));
              if (i >= 0) return { s, items, i };
            }
            for (const s of list) {
              if (s.mine || s.name !== g.authorName) continue;
              const items = (s.items && s.items.length) ? s.items : [];
              if (!items.length) continue;
              if (g.mediaUrl || !g.caption) continue;
              const i = items.findIndex(it => !it.mediaUrl && it.caption === g.caption);
              if (i < 0) continue;
              return { s, items, i };
            }
          } catch (e) {}
          return null;
        }
        // A glimpse lasts 24 hours. Once the live glimpses have loaded and this one isn't among them, it has expired.
        function cgvIsExpired(g){
          try {
            if (typeof remoteGlimpsesLoaded !== 'undefined' && !remoteGlimpsesLoaded) return false;
            return !cgvFind(g);
          } catch (e) { return false; }
        }
        function convoMarkExpiredGlimpses(){
          try {
            document.querySelectorAll('[data-gidx]').forEach(el => {
              const g = convoGlimpseCards[Number(el.getAttribute('data-gidx'))];
              if (g && cgvIsExpired(g)) el.classList.add('gq-expired');
            });
          } catch (e) {}
        }
        function convoCheckExpiredSoon(){
          // The first glimpse load may still be running when the chat draws: re-check once it is done
          if (typeof remoteGlimpsesLoaded !== 'undefined' && !remoteGlimpsesLoaded && typeof loadRemoteGlimpses === 'function') {
            Promise.resolve(loadRemoteGlimpses()).catch(() => {}).then(() => setTimeout(convoMarkExpiredGlimpses, 0));
          } else setTimeout(convoMarkExpiredGlimpses, 0);
        }
        function openGlimpseCardViewer(idx){
          const g = convoGlimpseCards[idx];
          if (!g) return;
          let f = cgvFind(g);
          if (!f) {
            // Not in the live glimpses: either they haven't loaded yet, or this glimpse has expired
            // (glimpses last 24 hours). An expired one opens nothing.
            if (typeof remoteGlimpsesLoaded !== 'undefined' && !remoteGlimpsesLoaded && typeof loadRemoteGlimpses === 'function' && !g.__retried) {
              g.__retried = true;
              Promise.resolve(loadRemoteGlimpses()).catch(() => {}).then(() => openGlimpseCardViewer(idx));
              return;
            }
            convoMarkExpiredGlimpses();
            if (typeof openAppAlertModal === 'function') openAppAlertModal("This glimpse isn't available anymore.");
            return;
          }
          closeGlimpseCardViewer();
          cgvState = { s: f.s, items: f.items, i: f.i };
          const modal = document.createElement('div');
          modal.id = 'convoGlimpseViewerModal';
          modal.className = 'fixed inset-0 z-50 flex flex-col';
          modal.style.cssText = 'background:#000;color:#fff;';
          document.body.appendChild(modal);
          cgvRender();
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeGlimpseCardViewer(fromPopState));
        }
        function cgvClear(){ if (cgvTimer) { clearInterval(cgvTimer); cgvTimer = null; } }
        // One screen of the chat glimpse viewer (also used as the picture of the neighbouring screen
        // while a sideways swipe is in progress)
        function cgvScreenHTML(idx){
          const { s, items } = cgvState;
          const item = items[idx];
          const isVideo = item.mediaType === 'video' && item.mediaUrl;
          const light = !item.mediaUrl && item.bgStyle && item.bgStyle.indexOf('#ffffff') !== -1;
          const fg = light ? '#0a2540' : '#ffffff';
          const bg = item.mediaUrl ? '#000' : (item.bgStyle || `linear-gradient(135deg, ${NAVY}, ${ROYAL})`);
          const segs = items.map((it, i) => `<div class="h-1 flex-1 rounded-full overflow-hidden" style="background:${light ? 'rgba(10,37,64,.2)' : 'rgba(255,255,255,.3)'};"><div id="cgv-fill-${i}" class="h-full" style="background:${fg};width:${i < idx ? '100%' : '0%'};"></div></div>`).join('');
          let body;
          if (isVideo) body = `<video id="cgv-video" src="${escapeHtml(item.mediaUrl)}" ${item.posterUrl ? `poster="${escapeHtml(item.posterUrl)}"` : ''} autoplay playsinline style="max-width:100%;max-height:100%;"></video>`;
          else if (item.mediaUrl) body = `<img src="${escapeHtml(item.mediaUrl)}" alt="" draggable="false" style="max-width:100%;max-height:100%;object-fit:contain;">`;
          else body = `<div class="px-8 text-center text-lg font-medium" style="color:${fg};">${escapeHtml(item.caption || '')}</div>`;
          const age = (typeof glimpseAgeLabel === 'function') ? glimpseAgeLabel(item.createdAt || (s.mine ? item.id : 0)) : '';
          const photo = s.mine && typeof profileData !== 'undefined' && profileData.photo ? profileData.photo : (s.photo || s.avatar || '');
          return `
            <div id="convo-glimpse-viewer-screen" class="flex flex-col h-full w-full" style="touch-action:none;background:${bg};color:${fg};"
                 ontouchstart="glimpsePullStart(event, cgvPullCfg())" ontouchmove="glimpsePullMove(event)" ontouchend="glimpsePullEnd(event)" ontouchcancel="glimpsePullEnd(event)">
              <div class="flex gap-1.5 px-3 flex-shrink-0" style="padding-top:calc(env(safe-area-inset-top, 12px) + 10px);">${segs}</div>
              <div class="flex items-center gap-3 px-4 py-3 flex-shrink-0" style="z-index:2;">
                <button onclick="closeGlimpseCardViewer()" aria-label="Back" class="w-9 h-9 flex items-center justify-center" style="color:${fg};">${IconBold('back','w-5 h-5')}</button>
                ${photo ? `<img src="${escapeHtml(photo)}" class="w-8 h-8 rounded-full object-cover" alt="">` : ''}
                <div class="min-w-0 flex-1">
                  <div class="text-base font-semibold truncate leading-tight">${escapeHtml(s.mine ? 'Your glimpse' : (s.name || 'Glimpse'))}</div>
                  <div class="text-xs leading-tight" style="opacity:.7;">${escapeHtml(age || '')}</div>
                </div>
              </div>
              <div class="flex-1 relative min-h-0 flex items-center justify-center overflow-hidden">
                ${body}
                ${(item.caption && item.mediaUrl) ? `<div class="absolute left-0 right-0 px-6 py-4 text-sm text-white text-center pointer-events-none" style="bottom:0;background:linear-gradient(to top, rgba(0,0,0,0.55), transparent);padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 16px);">${escapeHtml(item.caption)}</div>` : ''}
                <div class="absolute inset-0 flex">
                  <button onclick="cgvStep(-1)" aria-label="Previous" class="h-full" style="width:35%;background:transparent;"></button>
                  <button onclick="cgvStep(1)" aria-label="Next" class="h-full" style="width:65%;background:transparent;"></button>
                </div>
              </div>
            </div>`;
        }
        // Drag down closes it; drag sideways follows the finger to the next/previous glimpse
        let cgvHold = false;
        function cgvPullCfg(){
          return {
            screenId: 'convo-glimpse-viewer-screen',
            onClose: closeGlimpseCardViewer,
            onPause: () => { cgvHold = true; const v = document.getElementById('cgv-video'); if (v) { try { v.pause(); } catch (e) {} } },
            onResume: () => cgvResume(),
            hs: {
              neighbor: dir => {
                if (!cgvState) return null;
                const n = cgvState.i + dir;
                return (n >= 0 && n < cgvState.items.length) ? cgvScreenHTML(n) : null;
              },
              commit: dir => { cgvHold = false; cgvStep(dir); },
              onPause: () => { cgvHold = true; const v = document.getElementById('cgv-video'); if (v) { try { v.pause(); } catch (e) {} } },
              onResume: () => cgvResume(),
            },
          };
        }
        function cgvResume(){
          cgvHold = false;
          const v = document.getElementById('cgv-video');
          if (v) { try { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
        }
        function cgvRender(){
          const modal = document.getElementById('convoGlimpseViewerModal');
          if (!modal || !cgvState) return;
          cgvClear();
          cgvHold = false;
          const { s, items } = cgvState;
          const idx = cgvState.i, item = items[idx];
          if (!s.mine && item.id != null && typeof glimpseViewRemote === 'function') { try { glimpseViewRemote(item.id); } catch (e) {} }
          const bg = item.mediaUrl ? '#000' : (item.bgStyle || `linear-gradient(135deg, ${NAVY}, ${ROYAL})`);
          modal.style.background = bg;
          modal.innerHTML = cgvScreenHTML(idx);
          const fill = document.getElementById('cgv-fill-' + idx);
          // A glimpse video plays at most its first 60 seconds (GLIMPSE_MAX_SECONDS in feed.js)
          const maxSec = (typeof GLIMPSE_MAX_SECONDS !== 'undefined') ? GLIMPSE_MAX_SECONDS : 60;
          const vs = (item.trimStart > 0) ? Number(item.trimStart) : 0;
          const reqEnd = (item.trimEnd > vs) ? Number(item.trimEnd) : (vs + maxSec);
          const ve = Math.min(reqEnd, vs + maxSec);
          const vEl = document.getElementById('cgv-video');
          if (vEl && vs > 0) vEl.addEventListener('loadedmetadata', () => { try { if (vEl.currentTime < vs) vEl.currentTime = vs; } catch (e) {} });
          let elapsed = 0;
          const DUR = 5000;
          cgvTimer = setInterval(() => {
            const m = document.getElementById('convoGlimpseViewerModal');
            if (!m) { cgvClear(); return; }
            if (cgvHold) return;
            const v = document.getElementById('cgv-video');
            let p;
            if (v && v.duration > 0) {
              const end = Math.min(ve, v.duration);
              p = end > vs ? (v.currentTime - vs) / (end - vs) : 1;
              if (v.ended || v.currentTime >= end) { p = 1; try { v.pause(); } catch (e) {} }
            } else { elapsed += 60; p = elapsed / DUR; }
            if (fill) fill.style.width = Math.min(100, p * 100) + '%';
            if (p >= 1) cgvStep(1);
          }, 60);
        }
        function cgvStep(d){
          if (!cgvState) return;
          const n = cgvState.i + d;
          if (n < 0) { cgvState.i = 0; cgvRender(); return; }
          if (n >= cgvState.items.length) { closeGlimpseCardViewer(); return; }
          cgvState.i = n; cgvRender();
        }

        function convoImageAttachmentsHTML(images){
          if (!images || !images.length) return '';
          return stitchImageGridHTML(images.map(f => ({ src: f.url || f.dataUrl, name: f.name || 'photo.jpg' })), { download: true });
        }

        // ---- Photo grid + swipe gallery (messaging and Festus) ----
        // Several photos in one message sit in a tidy grid (1, 2, 3 or 2x2 with a "+N" tile). Tapping one opens a
        // full-screen gallery you can swipe through, with a back arrow on top and save / share options.
        const stitchGalleryRegistry = {};
        let stitchGalleryCounter = 0;
        function stitchGalleryRegister(items){
          const id = 'g' + (++stitchGalleryCounter);
          stitchGalleryRegistry[id] = items;
          const keys = Object.keys(stitchGalleryRegistry);
          if (keys.length > 400) delete stitchGalleryRegistry[keys[0]];
          return id;
        }
        function stitchImageGridHTML(items, opts){
          opts = opts || {};
          items = (items || []).filter(it => it && it.src);
          if (!items.length) return '';
          const gid = stitchGalleryRegister(items);
          const n = items.length;
          const tile = (it, i, extra) => `<div class="sg-tile" style="position:relative;overflow:hidden;background:#e5e7eb;${extra || ''}">
              <img src="${escapeHtml(it.src)}" alt="${escapeHtml(it.name || 'photo')}" loading="lazy" onclick="event.stopPropagation();openImageGallery('${gid}',${i})" class="cursor-pointer" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;">
            </div>`;
          const wrapStyle = 'width:240px;max-width:100%;border-radius:16px;overflow:hidden;' + (opts.align === 'end' ? 'margin-left:auto;' : '');
          if (n === 1) {
            const it = items[0], name = it.name || 'photo.jpg';
            return `<div class="relative" style="max-width:220px;width:100%;${opts.align === 'end' ? 'margin-left:auto;' : ''}">
              <img src="${escapeHtml(it.src)}" alt="${escapeHtml(name)}" onclick="openImageGallery('${gid}',0)" class="cursor-pointer" style="max-width:220px;max-height:280px;width:100%;border-radius:16px;object-fit:cover;display:block;">
            </div>`;
          }
          if (n === 2) {
            return `<div class="sg-grid" style="${wrapStyle}display:grid;grid-template-columns:1fr 1fr;gap:3px;aspect-ratio:2/1.35;">${tile(items[0],0)}${tile(items[1],1)}</div>`;
          }
          if (n === 3) {
            return `<div class="sg-grid" style="${wrapStyle}display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:3px;aspect-ratio:1/1;">${tile(items[0],0,'grid-row:1 / span 2;')}${tile(items[1],1)}${tile(items[2],2)}</div>`;
          }
          const extra = n - 4;
          const four = items.slice(0, 4).map((it, i) => {
            const cell = tile(it, i);
            if (i === 3 && extra > 0) {
              return cell.replace(/<\/div>\s*$/, `<div onclick="event.stopPropagation();openImageGallery('${gid}',3)" style="position:absolute;inset:0;background:rgba(0,0,0,.52);color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:600;cursor:pointer;">+${extra}</div></div>`);
            }
            return cell;
          }).join('');
          return `<div class="sg-grid" style="${wrapStyle}display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:3px;aspect-ratio:1/1;">${four}</div>`;
        }

        let stitchGallery = null;
        function openImageGallery(gid, startIndex){
          const items = stitchGalleryRegistry[gid];
          if (!items || !items.length) return;
          if (stitchGallery) closeImageGallery();
          const modal = document.createElement('div');
          modal.id = 'stitchGalleryModal';
          modal.style.cssText = 'position:fixed;inset:0;z-index:12500;background:#000;display:flex;flex-direction:column;touch-action:pan-x;';
          const n = items.length;
          const thumbs = n > 1 ? items.map((it, i) => `<button type="button" data-sg-thumb="${i}" onclick="stitchGalleryGo(${i})" aria-label="Photo ${i + 1}" style="flex:0 0 auto;width:46px;height:46px;border-radius:8px;overflow:hidden;border:2px solid transparent;padding:0;background:#222;opacity:.6;"><img data-sg-thumbimg="${i}" src="${escapeHtml(chatMediaSrc(it.src))}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;"></button>`).join('') : '';
          const topPad = 'calc(env(safe-area-inset-top, 0px) + 8px)';
          modal.innerHTML = `
            <div id="sg-top" style="position:absolute;top:0;left:0;right:0;z-index:3;display:flex;align-items:center;gap:12px;padding:${topPad} 14px 18px;background:linear-gradient(rgba(0,0,0,.65),rgba(0,0,0,0));color:#fff;transition:opacity .2s;">
              <button type="button" onclick="closeImageGallery()" aria-label="Close photo" style="width:44px !important;height:44px !important;min-width:44px !important;min-height:44px !important;max-width:44px !important;margin:0 !important;padding:0 !important;transform:none !important;corner-shape:round !important;display:flex;align-items:center;justify-content:center;border-radius:50% !important;background:#fff !important;color:#1e90ff !important;box-shadow:0 4px 14px rgba(0,0,0,.35) !important;flex-shrink:0;"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:23px !important;height:23px !important;margin:0 !important;flex-shrink:0;color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"><path d="M11 4.500L3.800 12l7.200 7.500M4.800 12h15.400" style="color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"/></svg></button>
              <div style="flex:1;min-width:0;"><div id="sg-title" style="font-size:16px;font-weight:600;line-height:1.2;"></div><div id="sg-sub" style="font-size:12px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div></div>
              <button type="button" onclick="event.stopPropagation();stitchGalleryShare()" aria-label="Share" style="width:44px !important;height:44px !important;min-width:44px !important;min-height:44px !important;max-width:44px !important;margin:0 !important;padding:0 !important;transform:none !important;corner-shape:round !important;display:flex;align-items:center;justify-content:center;border-radius:50% !important;background:#fff !important;color:#1e90ff !important;box-shadow:0 4px 14px rgba(0,0,0,.35) !important;flex-shrink:0;"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:20px !important;height:20px !important;margin:0 !important;flex-shrink:0;color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"><circle cx="18" cy="5" r="2.6" style="color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"/><circle cx="6" cy="12" r="2.6" style="color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"/><circle cx="18" cy="19" r="2.6" style="color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"/><path d="M8.300 10.800l7.400-4.300M8.300 13.200l7.400 4.300" style="color:#1e90ff !important;stroke:#1e90ff !important;fill:none !important;"/></svg></button>
            </div>
                        <div id="sg-scroller" style="flex:1;min-height:0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior:contain;">
              ${items.map((it, i) => `<div data-sg-slide="${i}" style="flex:0 0 100%;width:100%;height:100%;scroll-snap-align:center;scroll-snap-stop:always;display:flex;align-items:center;justify-content:center;"><img data-sg-img="${i}" src="${escapeHtml(chatMediaSrc(it.src))}" alt="${escapeHtml(it.name || 'photo')}" draggable="false" style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;user-select:none;-webkit-user-select:none;"></div>`).join('')}
            </div>
            ${n > 1 ? `<div id="sg-thumbs" style="position:relative;z-index:3;display:flex;gap:6px;overflow-x:auto;padding:10px 12px calc(env(safe-area-inset-bottom, 0px) + 12px);justify-content:${n > 6 ? 'flex-start' : 'center'};background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.7));scrollbar-width:none;">${thumbs}</div>` : '<div style="height:calc(env(safe-area-inset-bottom, 0px) + 12px);"></div>'}`;
          document.body.appendChild(modal);
          const scroller = modal.querySelector('#sg-scroller');
          stitchGallery = { items, index: 0, modal, scroller, barsHidden: false, timer: null, keyFn: null };
          const start = Math.max(0, Math.min(n - 1, startIndex | 0));
          scroller.style.scrollBehavior = 'auto';
          scroller.scrollLeft = start * scroller.clientWidth;
          stitchGallery.index = start;
          stitchGalleryUpdateUI();
          scroller.addEventListener('scroll', () => {
            clearTimeout(stitchGallery && stitchGallery.timer);
            if (!stitchGallery) return;
            stitchGallery.timer = setTimeout(() => {
              if (!stitchGallery) return;
              const w = scroller.clientWidth || 1;
              const i = Math.max(0, Math.min(n - 1, Math.round(scroller.scrollLeft / w)));
              if (i !== stitchGallery.index) { stitchGallery.index = i; stitchGalleryUpdateUI(); }
            }, 60);
          }, { passive: true });
          scroller.addEventListener('click', (e) => {
            const menu = modal.querySelector('#sg-menu');
            if (menu && menu.style.display !== 'none') { menu.style.display = 'none'; return; }
            if (e.target && e.target.tagName === 'IMG' || e.target === scroller || (e.target.dataset && e.target.dataset.sgSlide !== undefined)) stitchGalleryToggleBars();
          });
          modal.addEventListener('click', (e) => {
            const menu = modal.querySelector('#sg-menu');
            if (menu && menu.style.display !== 'none' && !menu.contains(e.target)) menu.style.display = 'none';
          });
          // Photos in the private chat bucket need a signed link: swap it in once we have it
          items.forEach((it, i) => {
            if (chatMediaSrc(it.src) === it.src && typeof parseChatMediaUrl === 'function' && parseChatMediaUrl(it.src)) {
              chatMediaResolve(it.src).then(u => {
                const im = modal.querySelector(`[data-sg-img="${i}"]`);
                if (im && u && u !== im.getAttribute('src')) im.src = u;
                const th = modal.querySelector(`[data-sg-thumbimg="${i}"]`);
                if (th && u && u !== th.getAttribute('src')) th.src = u;
              });
            }
          });
          stitchGallery.keyFn = (e) => {
            if (e.key === 'ArrowRight') stitchGalleryGo(stitchGallery.index + 1);
            else if (e.key === 'ArrowLeft') stitchGalleryGo(stitchGallery.index - 1);
            else if (e.key === 'Escape') closeImageGallery();
          };
          document.addEventListener('keydown', stitchGallery.keyFn);
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeImageGallery(fromPopState));
          stitchGallery.pushed = typeof pushModalBackHandler === 'function';
        }
        function stitchGalleryUpdateUI(){
          const g = stitchGallery; if (!g) return;
          const n = g.items.length, it = g.items[g.index] || {};
          const t = g.modal.querySelector('#sg-title'), s = g.modal.querySelector('#sg-sub');
          if (t) t.textContent = n > 1 ? (g.index + 1) + ' of ' + n : 'Photo';
          if (s) s.textContent = it.name || '';
          g.modal.querySelectorAll('[data-sg-thumb]').forEach(b => {
            const on = Number(b.getAttribute('data-sg-thumb')) === g.index;
            b.style.borderColor = on ? '#fff' : 'transparent';
            b.style.opacity = on ? '1' : '.6';
            if (on && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} }
          });
        }
        function stitchGalleryGo(i){
          const g = stitchGallery; if (!g) return;
          const n = g.items.length;
          if (i < 0 || i >= n) return;
          g.scroller.style.scrollBehavior = 'smooth';
          g.scroller.scrollTo({ left: i * g.scroller.clientWidth, behavior: 'smooth' });
        }
        function stitchGalleryToggleBars(){
          const g = stitchGallery; if (!g) return;
          g.barsHidden = !g.barsHidden;
          const top = g.modal.querySelector('#sg-top'), th = g.modal.querySelector('#sg-thumbs');
          if (top) { top.style.opacity = g.barsHidden ? '0' : '1'; top.style.pointerEvents = g.barsHidden ? 'none' : ''; }
          if (th) { th.style.opacity = g.barsHidden ? '0' : '1'; th.style.pointerEvents = g.barsHidden ? 'none' : ''; th.style.transition = 'opacity .2s'; }
        }
        function stitchGalleryToggleMenu(e){
          if (e) e.stopPropagation();
          const g = stitchGallery; if (!g) return;
          const m = g.modal.querySelector('#sg-menu');
          if (m) m.style.display = m.style.display === 'none' ? 'block' : 'none';
        }
        function stitchGalleryCurrent(){ return stitchGallery ? (stitchGallery.items[stitchGallery.index] || null) : null; }
        async function stitchGalleryShare(){
          const it = stitchGalleryCurrent(); if (!it) return;
          const m = stitchGallery.modal.querySelector('#sg-menu'); if (m) m.style.display = 'none';
          // Share a small thumbnail plus the link to Stittch, never the full photo or video itself
          const link = window.location.origin + '/';
          const title = 'Shared on Stittch';
          const text = (it.name && !/^photo\.jpg$/i.test(it.name) ? it.name + '\n' : '') + link;
          let thumb = null;
          try {
            const blob = await (await fetch(chatMediaSrc(it.src))).blob();
            const bmp = await createImageBitmap(blob);
            const scale = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
            const cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(bmp.width * scale)); cv.height = Math.max(1, Math.round(bmp.height * scale));
            cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
            const tb = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.8));
            if (tb) thumb = new File([tb], 'stitch-thumbnail.jpg', { type: 'image/jpeg' });
          } catch (err) {}
          try {
            if (thumb && navigator.canShare && navigator.canShare({ files: [thumb] })) { await navigator.share({ files: [thumb], title, text }); return; }
            if (navigator.share) { await navigator.share({ title, text, url: link }); return; }
          } catch (err) { if (err && err.name === 'AbortError') return; }
          try { await navigator.clipboard.writeText(link); if (typeof toast === 'function') toast('Link copied', 'Paste it anywhere to share.'); } catch (err) {}
        }
        function stitchGalleryOpenTab(){
          const it = stitchGalleryCurrent(); if (!it) return;
          const m = stitchGallery.modal.querySelector('#sg-menu'); if (m) m.style.display = 'none';
          try { window.open(chatMediaSrc(it.src), '_blank'); } catch (e) {}
        }
        function closeImageGallery(fromPopState){
          const g = stitchGallery;
          if (!g) return;
          stitchGallery = null;
          if (g.keyFn) document.removeEventListener('keydown', g.keyFn);
          clearTimeout(g.timer);
          g.modal.remove();
          if (g.pushed && typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState === true);
        }

        // Per-URL download state so re-renders (new messages arriving, etc.) don't reset an in-
        // progress download back to its idle icon
        const CONVO_DOC_STATE_STORAGE_KEY = 'stitchConvoDocDownloadState';
        let convoDocDownloadState = {};
        try {
          const savedDocState = JSON.parse(localStorage.getItem(CONVO_DOC_STATE_STORAGE_KEY) || '{}');
          Object.keys(savedDocState).forEach(url => {
            if (savedDocState[url] && savedDocState[url].status === 'done') convoDocDownloadState[url] = { status: 'done', progress: 1 };
          });
        } catch (e) {  }
        function persistConvoDocDownloadState(){
          try {
            const done = {};
            Object.keys(convoDocDownloadState).forEach(url => {
              if (convoDocDownloadState[url] && convoDocDownloadState[url].status === 'done') done[url] = { status: 'done' };
            });
            localStorage.setItem(CONVO_DOC_STATE_STORAGE_KEY, JSON.stringify(done));
          } catch (e) {  }
        }

        // Once a document has actually been fetched, keep the Blob around in memory so tapping the
        // chip again just opens/saves it straight away instead of hitting the network and re-
        let convoDocBlobCache = {};

        // Persistent cache of downloaded documents' actual bytes (not just the "done" status), so
        // reopening one doesn't need a fresh network fetch
        const CONVO_DOC_BLOB_DB_NAME = 'stitch-doc-blobs';
        let _docBlobDBPromise = null;
        function openConvoDocBlobDB(){
          if (!window.indexedDB) return Promise.resolve(null);
          if (!_docBlobDBPromise) {
            _docBlobDBPromise = new Promise((resolve) => {
              try {
                const req = indexedDB.open(CONVO_DOC_BLOB_DB_NAME, 1);
                req.onupgradeneeded = () => { req.result.createObjectStore('blobs'); };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
              } catch (e) { resolve(null); }
            });
          }
          return _docBlobDBPromise;
        }
        async function saveConvoDocBlobToDB(url, blob){
          try {
            const db = await openConvoDocBlobDB();
            if (!db) return;
            await new Promise((resolve) => {
              const tx = db.transaction('blobs', 'readwrite');
              tx.objectStore('blobs').put(blob, url);
              tx.oncomplete = resolve;
              tx.onerror = () => resolve();
            });
          } catch (e) {  }
        }
        async function loadConvoDocBlobFromDB(url){
          try {
            const db = await openConvoDocBlobDB();
            if (!db) return null;
            return await new Promise((resolve) => {
              const tx = db.transaction('blobs', 'readonly');
              const req = tx.objectStore('blobs').get(url);
              req.onsuccess = () => resolve(req.result || null);
              req.onerror = () => resolve(null);
            });
          } catch (e) { return null; }
        }

        function convoDocChipId(url){
          let h = 0;
          for (let i = 0; i < url.length; i++) h = (h * 31 + url.charCodeAt(i)) | 0;
          return 'convoDoc' + Math.abs(h);
        }

        // ---- File bubbles, WhatsApp style ----
        // Received file not downloaded yet: a download circle. While it downloads: a spinning ring around the
        // (still) download arrow. Once it is on the phone: the file-type badge (PDF, DOC...). Files you sent
        // yourself show the file-type badge straight away. Under the name: size and type, e.g. "1.0 MB • PDF".
        function convoDocExt(name){
          const m = /\.([A-Za-z0-9]{1,6})$/.exec(String(name || ''));
          return m ? m[1].toLowerCase() : '';
        }
        function convoFormatBytes(n){
          n = Number(n) || 0;
          if (!n) return '';
          if (n < 1024) return n + ' B';
          if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
          const mb = n / (1024 * 1024);
          return (mb >= 100 ? Math.round(mb) : mb.toFixed(1)) + ' MB';
        }
        function convoDocMetaText(name, size){
          const ext = convoDocExt(name);
          const parts = [];
          const sz = convoFormatBytes(size);
          if (sz) parts.push(sz);
          if (ext) parts.push(ext.toUpperCase());
          return parts.join(' \u2022 ');
        }
        function convoDocTypeBadgeHTML(name){
          const ext = convoDocExt(name);
          const map = {
            pdf: ['#e5383b', 'PDF'], doc: ['#2b6cb0', 'DOC'], docx: ['#2b6cb0', 'DOC'],
            xls: ['#1f9d55', 'XLS'], xlsx: ['#1f9d55', 'XLS'], csv: ['#1f9d55', 'CSV'],
            ppt: ['#e8731a', 'PPT'], pptx: ['#e8731a', 'PPT'], txt: ['#6b7280', 'TXT'], zip: ['#7c3aed', 'ZIP']
          };
          const t = map[ext] || ['#6b7280', (ext || 'FILE').slice(0, 4).toUpperCase()];
          // Workspace style: one plain icon (no colours) with the file type written small beneath it
          return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:currentColor;opacity:.9;"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H8a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2V7z"/><path d="M14 3v4h4M9 12h6M9 16h4"/></svg><em style="font-style:normal;font-size:9px;font-weight:700;letter-spacing:.05em;line-height:1;text-transform:uppercase;">${t[1]}</em></div>`;
        }
        // A ring that spins around an icon that stays still (the icon itself never rotates)
        function convoDocSpinnerHTML(innerHTML, tint){
          return `<div style="position:relative;width:100%;height:100%;border-radius:9999px;display:flex;align-items:center;justify-content:center;background:${tint.bg};color:${tint.fg};">`
            + `<svg viewBox="0 0 40 40" style="position:absolute;left:0;top:0;width:100%;height:100%;animation:classroom-spin 0.9s linear infinite;" aria-hidden="true">`
            + `<circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2.5"/>`
            + `<path d="M20 2a18 18 0 0 1 18 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`
            + innerHTML + `</div>`;
        }

        function convoDocIconHTML(state, mine, name){
          const badge = (inner, tint) => `<div class="w-full h-full rounded-full flex items-center justify-center" style="background:${tint.bg};color:${tint.fg};">${inner}</div>`;
          const soft = mine ? { bg: 'rgba(255,255,255,0.22)', fg: '#fff' } : { bg: 'rgba(30,144,255,0.12)', fg: ROYAL };
          const softError = mine ? { bg: 'rgba(255,255,255,0.22)', fg: '#fff' } : { bg: 'rgba(239,68,68,0.12)', fg: '#ef4444' };
          if (state && (state.status === 'downloading' || state.status === 'opening')) {
            // The ring spins; the arrow in the middle stays still
            return convoDocSpinnerHTML(Icon('download','w-4 h-4'), soft);
          }
          if (state && state.status === 'error') return badge(Icon('close','w-3.5 h-3.5'), softError);
          // On the phone already (downloaded, or sent by you): show what kind of file it is
          if ((state && state.status === 'done') || mine) return `<div class="w-full h-full flex items-center justify-center">${convoDocTypeBadgeHTML(name)}</div>`;
          return badge(Icon('download','w-4 h-4'), soft);
        }

        function convoDocCaptionText(url, state, name, size){
          if (state && state.status === 'downloading') {
            const pct = state.progress > 0 && state.progress < 1 ? Math.round(state.progress * 100) : 0;
            return pct ? ('Downloading\u2026 ' + pct + '%') : 'Downloading\u2026';
          }
          if (state && state.status === 'opening') return 'Opening\u2026';
          if (state && state.status === 'error') return 'Failed, tap to retry';
          return convoDocMetaText(name, size);
        }

        function convoUpdateDocChipDOM(url){
          const id = convoDocChipId(url);
          const state = convoDocDownloadState[url] || { status: 'idle' };
          const iconEl = document.getElementById(id + '-icon');
          const capEl = document.getElementById(id + '-caption');
          if (iconEl) iconEl.innerHTML = convoDocIconHTML(state, iconEl.dataset.mine === '1', iconEl.dataset.name || '');
          if (capEl) capEl.textContent = convoDocCaptionText(url, state, capEl.dataset.name || '', Number(capEl.dataset.size) || 0);
        }

        function convoFileAttachmentsHTML(files, mine){
          if (!files || !files.length) return '';
          const nameStyle = 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;line-height:1.3;';
          return `
            <div class="flex flex-col gap-1.5">
              ${files.map(f => {
                const fsize = Number(f.size) || (f.file && f.file.size) || 0;
                if (!f.url && (f.failed || !(f.file instanceof Blob))) {
                  // It was refused, or the app closed before it finished: never leave it spinning
                  return `
                    <div class="flex items-center gap-2.5" style="background:${mine ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.06)'};border-radius:15px;padding:10px 12px 9px 10px;">
                      <div class="flex items-center justify-center flex-shrink-0" style="width:46px;height:46px;">${convoDocTypeBadgeHTML(f.name || '')}</div>
                      <div class="flex flex-col items-start text-left flex-1 min-w-0">
                        <span class="text-xs" style="${nameStyle}">${escapeHtml(f.name || 'File')}</span>
                        <div class="text-[10px] ${mine ? 'text-white/60' : 'text-gray-400'} mt-0.5 truncate w-full">${escapeHtml([mine ? 'Not sent' : 'Not available', convoFormatBytes(fsize)].filter(Boolean).join(', '))}</div>
                      </div>
                    </div>`;
                }
                if (!f.url) {
                  // Still sending: a ring spins around the file-type badge (like WhatsApp's upload progress)
                  const softUploading = mine ? { bg: 'rgba(255,255,255,0.22)', fg: '#fff' } : { bg: 'rgba(30,144,255,0.12)', fg: ROYAL };
                  return `
                    <div class="flex items-center gap-2.5" style="background:${mine ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.06)'};border-radius:15px;padding:10px 12px 9px 10px;">
                      <div class="flex items-center justify-center flex-shrink-0" style="width:46px;height:46px;">${convoDocSpinnerHTML(`<span style="position:relative;display:flex;">${Icon(convoFileIcon(f.type),'w-3.5 h-3.5')}</span>`, softUploading)}</div>
                      <div class="flex flex-col items-start text-left flex-1 min-w-0">
                        <span class="text-xs" style="${nameStyle}">${escapeHtml(f.name)}</span>
                        <div class="text-[10px] ${mine ? 'text-white/60' : 'text-gray-400'} mt-0.5 truncate w-full">${escapeHtml(['Sending\u2026', convoFormatBytes(fsize)].filter(Boolean).join(' \u2022 '))}</div>
                      </div>
                    </div>`;
                }
                const id = convoDocChipId(f.url);
                const state = convoDocDownloadState[f.url] || { status: 'idle' };
                // The circle is the download control (tap it to fetch/open the raw file);
                // the filename/caption area opens Stittch's own in-app viewer for previewable types.
                return `
                  <div class="flex items-center gap-2.5" style="background:${mine ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.06)'};border-radius:15px;padding:10px 12px 9px 10px;">
                    <button type="button" id="${id}-icon" data-mine="${mine ? '1' : '0'}" data-name="${escapeHtml(f.name || '')}" onclick="event.stopPropagation(); convoDownloadDocument('${encUriArg(f.url)}','${encUriArg(f.name || '')}')" class="flex items-center justify-center flex-shrink-0" style="width:46px;height:46px;" aria-label="Download">${convoDocIconHTML(state, mine, f.name || '')}</button>
                    <button type="button" id="${id}" onclick="openConvoDocViewer('${encUriArg(f.url)}','${encUriArg(f.name || '')}')" class="flex flex-col items-start text-left flex-1 min-w-0">
                      <span class="text-xs block w-full" style="${nameStyle}">${escapeHtml(f.name)}</span>
                      <div id="${id}-caption" data-name="${escapeHtml(f.name || '')}" data-size="${fsize}" class="text-[10px] ${mine ? 'text-white/60' : 'text-gray-400'} mt-0.5 truncate w-full">${escapeHtml(convoDocCaptionText(f.url, state, f.name || '', fsize))}</div>
                    </button>
                  </div>${/\.(docx|xlsx|xlsm|xls|csv|ods|pptx)$/i.test(f.name || '') && window.LW ? `
                  <button type="button" class="cv-editlive${mine ? ' mine' : ''}" onclick="event.stopPropagation();LW.importChatFile('${encUriArg(f.url)}','${encUriArg(f.name || '')}')"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h4"/><path d="M14 3v5h5M19 8v2"/><path d="M13.5 20.5l.8-2.7 5.4-5.4a1.4 1.4 0 012 2l-5.4 5.4z"/></svg>Edit together live</button>` : ''}`;
              }).join('')}
            </div>`;
        }

        // Downloads the file in place (fetch + blob, saved via a throwaway <a download> click)
        // instead of navigating to it in a new tab
        function canShareFiles(file){
          return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
        }

        // Used to gate the Web Share attempt in convoOpenDocumentBlob to phones/tablets only
        function isMobileDevice(){
          if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') return navigator.userAgentData.mobile;
          return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
        }

        // Saves a photo/video straight to the phone (gallery / downloads) instead of opening it in a tab.
        // iPhone/iPad: the share sheet's "Save Image / Save Video" puts it in Photos; everything else:
        // a direct file download, which Android lists in the gallery and Downloads.
        function isIOSDevice(){
          return /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        }
        function mediaExtFromType(type){
          const t = String(type || '').toLowerCase();
          const map = { 'image/jpeg':'jpg', 'image/jpg':'jpg', 'image/png':'png', 'image/webp':'webp', 'image/gif':'gif', 'image/heic':'heic', 'video/mp4':'mp4', 'video/quicktime':'mov', 'video/webm':'webm' };
          return map[t] || (t.indexOf('video/') === 0 ? 'mp4' : 'jpg');
        }
        function isMediaBlobOrName(blob, name){
          const t = (blob && blob.type) || '';
          if (/^(image|video)\//i.test(t)) return true;
          return /\.(jpe?g|png|webp|gif|heic|heif|mp4|mov|webm|m4v)$/i.test(String(name || ''));
        }
        async function saveMediaToDevice(blob, name){
          let fname = String(name || '').replace(/[\\/:*?"<>|]+/g, '_').trim();
          if (!fname || !/\.[A-Za-z0-9]{2,5}$/.test(fname)) fname = (fname || ('stitch-' + Date.now())) + '.' + mediaExtFromType(blob.type);
          if (isIOSDevice()) {
            try {
              const file = new File([blob], fname, { type: blob.type || 'image/jpeg' });
              if (canShareFiles(file)) { await navigator.share({ files: [file] }); return true; }
            } catch (err) {
              if (err && err.name === 'AbortError') return false;
            }
          }
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = fname;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
          if (typeof pushInAppNotification === 'function') {
            try { pushInAppNotification('Saved', (/^video\//i.test(blob.type || '') ? 'Video' : 'Photo') + ' saved to your media'); } catch (e) {}
          }
          return true;
        }
        // Feed posts: fetch the picture/video and save it to the phone
        async function saveMediaFromUrl(url, name){
          try {
            const res = await fetch(await chatMediaResolve(url));
            if (!res.ok) throw new Error('Download failed (' + res.status + ')');
            return await saveMediaToDevice(await res.blob(), name);
          } catch (err) {
            console.warn('Saving media failed, opening the file directly instead:', err);
            try { window.open(url, '_blank'); } catch (e) {}
            return false;
          }
        }

        // Browsers can only render a handful of types inline -- PDFs, images, plain text
        function isBrowserPreviewableMime(type){
          return !!type && (type === 'application/pdf' || type.indexOf('image/') === 0 || type.indexOf('text/') === 0);
        }

        async function convoOpenDocumentBlob(blob, name){
          // Photos and videos go to the phone's media, not into a new tab or a share sheet of apps
          if (isMediaBlobOrName(blob, name)) { await saveMediaToDevice(blob, name); return; }
          const type = blob.type || 'application/octet-stream';
          const file = new File([blob], name || 'document', { type });
          // The share sheet is only the right move on a phone/tablet, where there's no obvious
          // "open" surface otherwise
          if (isMobileDevice() && canShareFiles(file)) {
            try {
              await navigator.share({ files: [file], title: name || 'Document' });
              return;
            } catch (err) {
              if (err && err.name === 'AbortError') return; // user dismissed the sheet, not an error
              if (err && err.name === 'NotAllowedError') {
                // Expected, not a bug: the share sheet requires being called within the window right after
                // a user tap ("transient activation")
                console.info('Share sheet unavailable for this tap (activation window expired) -- opening the document directly instead.');
              } else {
                console.warn('Sharing the document failed, falling back to opening it directly:', err);
              }
              // fall through to the fallback below
            }
          } else if (isMobileDevice()) {
            console.warn('This browser does not support sharing files for this document type -- falling back to opening it directly. type=', type);
          }
          const blobUrl = URL.createObjectURL(blob);
          if (isBrowserPreviewableMime(type)) {
            window.open(blobUrl, '_blank');
            setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
          } else {
            // Not something the browser can render
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = name || 'download';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
          }
        }

        // First tap: fetch + save to disk (with progress)
        async function convoDownloadDocument(encodedUrl, encodedName){
          const url = decodeURIComponent(encodedUrl);
          const name = decodeURIComponent(encodedName || '');
          const current = convoDocDownloadState[url];
          if (current && (current.status === 'downloading' || current.status === 'opening')) return;

          if (current && current.status === 'done') {
            if (convoDocBlobCache[url]) {
              convoOpenDocumentBlob(convoDocBlobCache[url], name);
              return;
            }
            // Try the fast local cache first
            const dbBlob = await loadConvoDocBlobFromDB(url);
            if (dbBlob) {
              convoDocBlobCache[url] = dbBlob;
              convoOpenDocumentBlob(dbBlob, name);
              return;
            }
            // Not in the local cache (cleared, or downloaded before this feature existed)
            convoDocDownloadState[url] = { status: 'opening', progress: 1 };
            convoUpdateDocChipDOM(url);
            try {
              const res = await fetch(await chatMediaResolve(url));
              if (!res.ok) throw new Error('Open failed (' + res.status + ')');
              const blob = await res.blob();
              convoDocBlobCache[url] = blob;
              saveConvoDocBlobToDB(url, blob);
              convoDocDownloadState[url] = { status: 'done', progress: 1 };
              convoUpdateDocChipDOM(url);
              convoOpenDocumentBlob(blob, name);
            } catch (err) {
              console.warn('Reopening a previously downloaded document failed:', err);
              convoDocDownloadState[url] = { status: 'error', progress: 0 };
              convoUpdateDocChipDOM(url);
            }
            return;
          }

          convoDocDownloadState[url] = { status: 'downloading', progress: 0 };
          convoUpdateDocChipDOM(url);
          try {
            const res = await fetch(await chatMediaResolve(url));
            if (!res.ok) throw new Error('Download failed (' + res.status + ')');
            const total = Number(res.headers.get('content-length')) || 0;
            // Keep the real Content-Type from the response on the chunked path
            const contentType = res.headers.get('content-type') || '';
            let blob;
            if (res.body && res.body.getReader) {
              const reader = res.body.getReader();
              const chunks = [];
              let received = 0;
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                received += value.length;
                if (total) {
                  convoDocDownloadState[url].progress = received / total;
                  convoUpdateDocChipDOM(url);
                }
              }
              blob = new Blob(chunks, contentType ? { type: contentType } : undefined);
            } else {
              blob = await res.blob();
            }
            convoDocBlobCache[url] = blob;
            saveConvoDocBlobToDB(url, blob);
            convoDocDownloadState[url] = { status: 'done', progress: 1 };
            persistConvoDocDownloadState();
            convoUpdateDocChipDOM(url);
            // Route the freshly-downloaded file through the same open/share logic as a repeat tap,
            // instead of unconditionally forcing a save-to-disk
            convoOpenDocumentBlob(blob, name);
            return;
          } catch (err) {
            console.warn('Document download failed:', err);
            convoDocDownloadState[url] = { status: 'error', progress: 0 };
          }
          convoUpdateDocChipDOM(url);
        }

        // ---- In-app document viewer (docx / pdf / txt / csv) ----
        function convoDocViewerKind(name){
          const ext = (name || '').split('.').pop().toLowerCase();
          if (ext === 'docx') return 'docx';
          if (ext === 'pptx') return 'pptx';
          if (ext === 'pdf') return 'pdf';
          if (ext === 'txt' || ext === 'csv') return 'text';
          return 'other';
        }

        let convoDocViewerState = null;

        async function getConvoDocBlobForViewer(url){
          if (convoDocBlobCache[url]) return convoDocBlobCache[url];
          const dbBlob = await loadConvoDocBlobFromDB(url);
          if (dbBlob) { convoDocBlobCache[url] = dbBlob; return dbBlob; }
          const res = await fetch(await chatMediaResolve(url));
          if (!res.ok) throw new Error('Could not load this file (' + res.status + ').');
          const blob = await res.blob();
          convoDocBlobCache[url] = blob;
          saveConvoDocBlobToDB(url, blob);
          convoDocDownloadState[url] = { status: 'done', progress: 1 };
          persistConvoDocDownloadState();
          convoUpdateDocChipDOM(url);
          return blob;
        }

        async function openConvoDocViewer(encodedUrl, encodedName){
          const url = decodeURIComponent(encodedUrl);
          const name = decodeURIComponent(encodedName || '');
          const kind = convoDocViewerKind(name);
          if (kind === 'other') { convoDownloadDocument(encodedUrl, encodedName); return; }
          convoDocViewerState = { url, name, kind, status: 'loading' };
          renderConvoDocViewer();
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeConvoDocViewer(fromPopState));
          try {
            const blob = await getConvoDocBlobForViewer(url);
            if (!convoDocViewerState || convoDocViewerState.url !== url) return;
            if (kind === 'docx') {
              const buf = await blob.arrayBuffer();
              convoDocViewerState.buf = buf;
              convoDocViewerState.status = 'ready';
              renderConvoDocViewer();
              await renderConvoDocViewerDocx();
            } else if (kind === 'pptx') {
              const buf = await blob.arrayBuffer();
              convoDocViewerState.buf = buf;
              convoDocViewerState.status = 'ready';
              renderConvoDocViewer();
              await renderConvoDocViewerPptx();
            } else if (kind === 'text') {
              const t = await blob.text();
              if (!convoDocViewerState || convoDocViewerState.url !== url) return;
              convoDocViewerState.text = t;
              convoDocViewerState.status = 'ready';
              renderConvoDocViewer();
            } else if (kind === 'pdf') {
              const buf = await blob.arrayBuffer();
              const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
              if (!convoDocViewerState || convoDocViewerState.url !== url) return;
              convoDocViewerState.pdfDoc = pdf;
              convoDocViewerState.pdfTotal = pdf.numPages;
              convoDocViewerState.status = 'ready';
              renderConvoDocViewer();
              renderConvoDocViewerPdfPages();
            }
          } catch (err) {
            if (!convoDocViewerState || convoDocViewerState.url !== url) return;
            convoDocViewerState.status = 'error';
            convoDocViewerState.error = (err && err.message) ? err.message : 'Could not open this file.';
            renderConvoDocViewer();
          }
        }

        // ---- Documents in dark view: white PDF pages turn dark (styles.css does the turning, so switching between Light and Dark works
        // while a file is open). Pages that are already dark are left alone, and photos keep their real colours. ----
        function docDarkSample(src, x, y, w, h){
          const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true });
          g.fillStyle = '#fff'; g.fillRect(0, 0, 48, 48); g.drawImage(src, x, y, w, h, 0, 0, 48, 48);
          const d = g.getImageData(0, 0, 48, 48).data; let sum = 0, white = 0;
          for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; sum += l; if (l > 243) white++; }
          return { light: sum / 2304 / 255, white: white / 2304 };
        }
        async function docDark(canvas, page, viewport){
          try {
            const host = canvas.parentElement; if (!host) return; const run = canvas.__dk = {};
            host.querySelectorAll('.doc-ph').forEach(n => { if (n.__of === canvas) n.remove(); });
            const dk = docDarkSample(canvas, 0, 0, canvas.width, canvas.height).light > .5; canvas.classList.toggle('doc-dk', dk);
            if (!dk) return;
            const O = pdfjsLib.OPS, U = pdfjsLib.Util, list = await page.getOperatorList(), W = canvas.width, H = canvas.height, stack = [], rects = [];
            if (canvas.__dk !== run || !canvas.parentElement) return;   // turned to another page meanwhile
            let m = viewport.transform.slice();
            list.fnArray.forEach((f, i) => {
              const a = list.argsArray[i];
              if (f === O.save) stack.push(m); else if (f === O.restore) m = stack.pop() || m;
              else if (f === O.transform) m = U.transform(m, a);
              else if (f === O.paintFormXObjectBegin) { stack.push(m); if (a && a[0]) m = U.transform(m, a[0]); } else if (f === O.paintFormXObjectEnd) m = stack.pop() || m;
              else if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintJpegXObject) {
                const p = [[0, 0], [1, 0], [0, 1], [1, 1]].map(q => U.applyTransform(q, m)), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
                const x = Math.max(0, Math.ceil(Math.min(...xs)) + 1), y = Math.max(0, Math.ceil(Math.min(...ys)) + 1), w = Math.min(W, Math.floor(Math.max(...xs)) - 1) - x, h = Math.min(H, Math.floor(Math.max(...ys)) - 1) - y;
                // a scan of the whole page turns dark like any page; so do logos on white
                if (w > 12 && h > 12 && w * h < W * H * .8 && rects.length < 40 && docDarkSample(canvas, x, y, w, h).white < .35) rects.push([x, y, w, h]);
              }
            });
            if (!rects.length) return;
            if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
            const pics = rects.map(([x, y, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'doc-ph'; c.__of = canvas; c.setAttribute('aria-hidden', 'true'); c.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h); host.appendChild(c); return c; });
            const place = () => { const k = canvas.offsetWidth / W, v = canvas.offsetHeight / H; pics.forEach((c, i) => { const r = rects[i]; c.style.cssText = `position:absolute!important;margin:0!important;max-width:none!important;max-height:none!important;pointer-events:none;left:${canvas.offsetLeft + r[0] * k}px;top:${canvas.offsetTop + r[1] * v}px;width:${r[2] * k}px!important;height:${r[3] * v}px!important`; }); };
            place(); try { new ResizeObserver(place).observe(canvas); } catch (e) {}
          } catch (e) {}
        }

        async function renderConvoDocViewerPdfPages(){
          const s = convoDocViewerState;
          if (!s || s.kind !== 'pdf' || !s.pdfDoc) return;
          const container = document.getElementById('doc-viewer-pdf-pages');
          if (!container) return;
          const width = Math.max(240, (container.clientWidth || 320) - 8);
          const dpr = Math.min(window.devicePixelRatio || 1, 3);
          for (let i = 1; i <= s.pdfTotal; i++) {
            if (!convoDocViewerState || convoDocViewerState.url !== s.url) return;
            const page = await s.pdfDoc.getPage(i);
            const unscaled = page.getViewport({ scale: 1 });
            const cssScale = width / unscaled.width;
            const viewport = page.getViewport({ scale: cssScale * dpr });
            const canvas = document.createElement('canvas');
            canvas.width = Math.floor(viewport.width);
            canvas.height = Math.floor(viewport.height);
            canvas.style.width = width + 'px';
            canvas.style.height = Math.floor(unscaled.height * cssScale) + 'px';
            canvas.style.background = '#fff';
            canvas.className = 'rounded shadow-sm flex-shrink-0';
            container.appendChild(canvas);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            await docDark(canvas, page, viewport);
          }
        }

        // Scales a fixed-size rendered page (Word sheet / slide) down so it fits the screen width exactly
        function convoDocFitToWidth(host, inner, naturalW){
          if (!host || !inner || !naturalW) return;
          const avail = Math.max(200, host.clientWidth - 12);
          const k = Math.min(1, avail / naturalW);
          inner.style.zoom = k;
          inner.dataset.fitK = k;
        }

        async function renderConvoDocViewerDocx(){
          const s = convoDocViewerState;
          if (!s || s.kind !== 'docx' || !s.buf) return;
          const host = document.getElementById('doc-viewer-docx');
          if (!host) return;
          try {
            if (!window.docx || !docx.renderAsync) throw new Error('layout renderer unavailable');
            host.innerHTML = '';
            const inner = document.createElement('div');
            inner.className = 'doc-viewer-docx-inner';
            host.appendChild(inner);
            await docx.renderAsync(s.buf, inner, null, {
              className: 'docx', inWrapper: true, ignoreWidth: false, ignoreHeight: false,
              breakPages: true, renderHeaders: true, renderFooters: true, renderFootnotes: true,
              useBase64URL: true, experimental: false
            });
            if (!convoDocViewerState || convoDocViewerState.url !== s.url) return;
            // phones have no Symbol or Wingdings font: Word's bullet marks become normal ones
            inner.querySelectorAll('style').forEach(n => { if (/[\uf000-\uf0ff]/.test(n.textContent)) n.textContent = n.textContent.replace(/[\uf000-\uf0ff]/g, '\u2022').replace(/font-family:\s*["']?(Symbol|Wingdings)["']?/gi, 'font-family: Arial, sans-serif'); });
            const secs = inner.querySelectorAll('section.docx');
            let maxW = 0;
            secs.forEach(x => { maxW = Math.max(maxW, x.offsetWidth); });
            convoDocFitToWidth(host, inner, maxW || inner.scrollWidth);
            s.fit = () => { inner.style.zoom = 1; let m = 0; inner.querySelectorAll('section.docx').forEach(x => { m = Math.max(m, x.offsetWidth); }); convoDocFitToWidth(host, inner, m || inner.scrollWidth); };
          } catch (err) {
            // Fallback: simple reflowed view
            try {
              const result = await mammoth.convertToHtml({ arrayBuffer: s.buf });
              if (!convoDocViewerState || convoDocViewerState.url !== s.url) return;
              host.innerHTML = '<div class="doc-viewer-page doc-viewer-content">' + sanitizeDocHtml(result.value || '<p>No readable content was found in this file.</p>') + '</div>';
            } catch (e2) {
              convoDocViewerState.status = 'error';
              convoDocViewerState.error = (e2 && e2.message) ? e2.message : 'Could not open this file.';
              renderConvoDocViewer();
            }
          }
        }

        // ---- PowerPoint (.pptx) slide preview, drawn at real slide proportions and fitted to the screen ----
        async function renderConvoDocViewerPptx(){
          const s = convoDocViewerState;
          if (!s || s.kind !== 'pptx' || !s.buf) return;
          const host = document.getElementById('doc-viewer-pptx');
          if (!host) return;
          const EMU = 9525; // EMU per CSS px
          const $$ = (el, n) => el ? Array.from(el.getElementsByTagNameNS('*', n)) : [];
          const kids = (el, n) => el ? Array.from(el.children).filter(c => c.localName === n) : [];
          const kid = (el, n) => kids(el, n)[0] || null;
          const parse = async (zip, path) => { const f = zip.file(path); return f ? new DOMParser().parseFromString(await f.async('string'), 'application/xml') : null; };
          const relsOf = async (zip, path) => {
            const dir = path.replace(/[^/]+$/, ''), file = path.split('/').pop();
            const d = await parse(zip, dir + '_rels/' + file + '.rels'); const m = {};
            $$(d, 'Relationship').forEach(r => {
              let t = r.getAttribute('Target') || '';
              if (r.getAttribute('TargetMode') !== 'External') {
                const parts = (t.startsWith('/') ? t.slice(1) : dir + t).split('/'); const out = [];
                parts.forEach(x => { if (x === '..') out.pop(); else if (x !== '.') out.push(x); });
                t = out.join('/');
              }
              m[r.getAttribute('Id')] = { target: t, type: r.getAttribute('Type') || '' };
            });
            return m;
          };
          try {
            if (typeof JSZip === 'undefined') throw new Error('PowerPoint preview is still loading, try again in a moment.');
            const zip = await JSZip.loadAsync(s.buf);
            const pres = await parse(zip, 'ppt/presentation.xml');
            const sz = pres && $$(pres, 'sldSz')[0];
            const SW = (sz ? +sz.getAttribute('cx') : 9144000) / EMU, SH = (sz ? +sz.getAttribute('cy') : 6858000) / EMU;
            const presRels = await relsOf(zip, 'ppt/presentation.xml');
            let slidePaths = $$(pres, 'sldId').map(n => presRels[n.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')]).filter(Boolean).map(r => r.target);
            if (!slidePaths.length) slidePaths = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
            // theme colours
            const themeColors = { tx1: '000000', bg1: 'FFFFFF', tx2: '1F2937', bg2: 'F3F4F6' };
            const themePath = Object.keys(zip.files).find(n => /^ppt\/theme\/theme\d+\.xml$/.test(n));
            if (themePath) {
              const th = await parse(zip, themePath); const cs = $$(th, 'clrScheme')[0];
              if (cs) kids(cs, 'dk1').concat(kids(cs,'lt1'),kids(cs,'dk2'),kids(cs,'lt2'),kids(cs,'accent1'),kids(cs,'accent2'),kids(cs,'accent3'),kids(cs,'accent4'),kids(cs,'accent5'),kids(cs,'accent6')).forEach(c => {
                const v = c.firstElementChild; if (!v) return;
                const hex = v.getAttribute('val') === null ? v.getAttribute('lastClr') : v.getAttribute('val');
                const key = c.localName; if (hex) themeColors[key] = hex;
              });
              themeColors.tx1 = themeColors.dk1 || themeColors.tx1; themeColors.bg1 = themeColors.lt1 || themeColors.bg1;
              themeColors.tx2 = themeColors.dk2 || themeColors.tx2; themeColors.bg2 = themeColors.lt2 || themeColors.bg2;
            }
            const colorOf = (fillEl) => {
              if (!fillEl) return null;
              const sf = fillEl.localName === 'solidFill' ? fillEl : kid(fillEl, 'solidFill'); if (!sf) return null;
              const c = sf.firstElementChild; if (!c) return null;
              if (c.localName === 'srgbClr') return '#' + c.getAttribute('val');
              if (c.localName === 'schemeClr') { const v = themeColors[c.getAttribute('val')]; return v ? '#' + v : null; }
              return null;
            };
            const lum = (hex) => { if (!hex || hex.length < 7) return 1; const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
            const bgOf = (doc) => { const bg = $$(doc, 'bg')[0]; if (!bg) return null; const pr = kid(bg, 'bgPr'); return pr ? colorOf(pr) : null; };
            const phOf = (sp) => { const nv = kid(sp, 'nvSpPr'); const nvPr = nv && kid(nv, 'nvPr'); return nvPr ? kid(nvPr, 'ph') : null; };
            const xfrmOf = (sp) => {
              const spPr = kid(sp, 'spPr'); const x = (spPr && kid(spPr, 'xfrm')) || kid(sp, 'xfrm'); if (!x) return null;
              const off = kid(x, 'off'), ext = kid(x, 'ext'); if (!off || !ext) return null;
              return { x: +off.getAttribute('x') / EMU, y: +off.getAttribute('y') / EMU, w: +ext.getAttribute('cx') / EMU, h: +ext.getAttribute('cy') / EMU, rot: +(x.getAttribute('rot') || 0) / 60000 };
            };
            const findPh = (doc, ph) => {
              if (!doc || !ph) return null; const idx = ph.getAttribute('idx'), type = ph.getAttribute('type');
              const sps = $$(doc, 'sp'); let hit = null;
              for (const sp of sps) { const q = phOf(sp); if (!q) continue; if (idx && q.getAttribute('idx') === idx) { hit = sp; break; } }
              if (!hit) for (const sp of sps) { const q = phOf(sp); if (q && type && q.getAttribute('type') === type) { hit = sp; break; } }
              return hit;
            };
            const emptyStyle = {};
            const renderParas = (txBody, ph, baseColor, scaleK) => {
              if (!txBody) return '';
              const type = ph ? (ph.getAttribute('type') || 'body') : null;
              const defPt = type === 'title' || type === 'ctrTitle' ? 40 : type === 'subTitle' ? 24 : type ? 20 : 18;
              return kids(txBody, 'p').map(p => {
                const pPr = kid(p, 'pPr') || emptyStyle; const get = (n) => (pPr.getAttribute ? pPr.getAttribute(n) : null);
                const algn = get('algn'); const ta = algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : algn === 'just' ? 'justify' : 'left';
                const bu = pPr.getAttribute ? kid(pPr, 'buChar') : null;
                const lvl = +(get('lvl') || 0); const marL = +(get('marL') || 0) / EMU;
                const pad = bu ? Math.max(marL, 18 + lvl * 18) : marL;
                const endPr = kid(p, 'endParaRPr');
                let inner = '';
                Array.from(p.children).forEach(r => {
                  if (r.localName === 'br') { inner += '<br>'; return; }
                  if (r.localName !== 'r' && r.localName !== 'fld') return;
                  const rPr = kid(r, 'rPr'); const t = kid(r, 't'); const txt = t ? t.textContent : '';
                  const szA = rPr && rPr.getAttribute('sz'); const pt = (szA ? +szA / 100 : defPt) * scaleK;
                  const col = (rPr && colorOf(kid(rPr, 'solidFill') && rPr)) || baseColor;
                  const b = rPr && rPr.getAttribute('b') === '1' || (!szA && (type === 'title' || type === 'ctrTitle') && !(rPr && rPr.getAttribute('b') === '0'));
                  const it = rPr && rPr.getAttribute('i') === '1'; const u = rPr && rPr.getAttribute('u') && rPr.getAttribute('u') !== 'none';
                  inner += '<span style="font-size:' + (pt * 1.333).toFixed(1) + 'px;color:' + col + ';' + (b ? 'font-weight:700;' : '') + (it ? 'font-style:italic;' : '') + (u ? 'text-decoration:underline;' : '') + '">' + escapeHtml(txt) + '</span>';
                });
                if (!inner) { const szA = endPr && endPr.getAttribute('sz'); inner = '<span style="font-size:' + (((szA ? +szA / 100 : defPt) * scaleK) * 1.333).toFixed(1) + 'px">&nbsp;</span>'; }
                return '<div style="text-align:' + ta + ';padding-left:' + pad + 'px;' + (bu ? 'text-indent:-14px;' : '') + 'margin:0 0 4px;line-height:1.2;">' + (bu ? '<span style="display:inline-block;width:14px;">&bull;</span>' : '') + inner + '</div>';
              }).join('');
            };
            host.innerHTML = '';
            const wrap = document.createElement('div'); wrap.className = 'doc-viewer-pptx-inner'; host.appendChild(wrap);
            for (let i = 0; i < slidePaths.length; i++) {
              if (!convoDocViewerState || convoDocViewerState.url !== s.url) return;
              const sPath = slidePaths[i]; const sDoc = await parse(zip, sPath); if (!sDoc) continue;
              const sRels = await relsOf(zip, sPath);
              const layoutRel = Object.values(sRels).find(r => /slideLayout$/.test(r.type));
              const layoutDoc = layoutRel ? await parse(zip, layoutRel.target) : null;
              const lRels = layoutRel ? await relsOf(zip, layoutRel.target) : {};
              const masterRel = Object.values(lRels).find(r => /slideMaster$/.test(r.type));
              const masterDoc = masterRel ? await parse(zip, masterRel.target) : null;
              const bg = bgOf(sDoc) || bgOf(layoutDoc) || bgOf(masterDoc) || '#ffffff';
              const baseColor = lum(bg) < 0.45 ? '#ffffff' : '#111827';
              const slideEl = document.createElement('div');
              slideEl.className = 'doc-viewer-slide';
              slideEl.style.cssText = 'position:relative;overflow:hidden;width:' + SW + 'px;height:' + SH + 'px;background:' + bg + ';font-family:Calibri,Arial,Helvetica,sans-serif;';
              const spTree = $$(sDoc, 'spTree')[0];
              const drawShapes = async (container) => {
                for (const el of Array.from(container.children)) {
                  if (el.localName === 'grpSp') { await drawShapes(el); continue; }
                  if (!['sp', 'pic', 'graphicFrame', 'cxnSp'].includes(el.localName)) continue;
                  const ph = el.localName === 'sp' ? phOf(el) : null;
                  let xf = xfrmOf(el);
                  if (!xf && ph) { const lsp = findPh(layoutDoc, ph); xf = (lsp && xfrmOf(lsp)) || null; if (!xf) { const msp = findPh(masterDoc, ph); xf = (msp && xfrmOf(msp)) || null; } }
                  if (!xf) continue;
                  const box = document.createElement('div');
                  box.style.cssText = 'position:absolute;left:' + xf.x + 'px;top:' + xf.y + 'px;width:' + xf.w + 'px;height:' + xf.h + 'px;box-sizing:border-box;overflow:hidden;' + (xf.rot ? 'transform:rotate(' + xf.rot + 'deg);' : '');
                  if (el.localName === 'pic') {
                    const blip = $$(el, 'blip')[0]; const rid = blip && blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
                    const rel = rid && sRels[rid]; const f = rel && zip.file(rel.target);
                    if (f) {
                      const ext = rel.target.split('.').pop().toLowerCase(); const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' }[ext];
                      if (mime) { const url = URL.createObjectURL(new Blob([await f.async('uint8array')], { type: mime })); (s.objectUrls = s.objectUrls || []).push(url); box.innerHTML = '<img alt="Image" src="' + url + '" style="width:100%;height:100%;object-fit:contain;display:block;">'; }
                    }
                  } else if (el.localName === 'graphicFrame') {
                    const tbl = $$(el, 'tbl')[0];
                    if (tbl) {
                      const rows = kids(tbl, 'tr');
                      box.innerHTML = '<table style="width:100%;border-collapse:collapse;table-layout:fixed;">' + rows.map(tr => '<tr>' + kids(tr, 'tc').map(tc => '<td style="border:1px solid #cbd5e1;padding:4px 6px;vertical-align:top;">' + renderParas(kid(tc, 'txBody'), null, baseColor, 0.8) + '</td>').join('') + '</tr>').join('') + '</table>';
                    } else continue;
                  } else {
                    const spPr = kid(el, 'spPr'); const fill = spPr ? colorOf(spPr) : null;
                    if (fill) box.style.background = fill;
                    const ln = spPr && kid(spPr, 'ln'); const lc = ln ? colorOf(ln) : null; if (lc) box.style.border = '1px solid ' + lc;
                    const prst = spPr && kid(spPr, 'prstGeom'); if (prst && /ellipse/.test(prst.getAttribute('prst') || '')) box.style.borderRadius = '50%'; else if (prst && /roundRect/.test(prst.getAttribute('prst') || '')) box.style.borderRadius = '12px';
                    const tx = kid(el, 'txBody');
                    if (tx) {
                      const bp = kid(tx, 'bodyPr'); const na = bp && kid(bp, 'normAutofit'); const fs = na && na.getAttribute('fontScale'); const k = fs ? +fs / 100000 : 1;
                      const anchor = bp && bp.getAttribute('anchor');
                      box.style.display = 'flex'; box.style.flexDirection = 'column'; box.style.justifyContent = anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start';
                      box.style.padding = '4px 8px';
                      const fillC = fill ? (lum(fill) < 0.45 ? '#ffffff' : '#111827') : baseColor;
                      box.innerHTML = renderParas(tx, ph, fillC, k);
                    }
                  }
                  slideEl.appendChild(box);
                }
              };
              if (spTree) await drawShapes(spTree);
              const holder = document.createElement('div'); holder.className = 'doc-viewer-slide-holder';
              holder.appendChild(slideEl);
              const label = document.createElement('div'); label.className = 'doc-viewer-slide-label'; label.textContent = (i + 1) + ' / ' + slidePaths.length;
              wrap.appendChild(holder); wrap.appendChild(label);
              holder._slide = slideEl; holder._w = SW; holder._h = SH;
            }
            const fitAll = () => {
              const avail = Math.max(200, host.clientWidth - 16); const k = Math.min(1, avail / SW);
              wrap.querySelectorAll('.doc-viewer-slide-holder').forEach(h => { h._slide.style.zoom = k; h.style.width = (SW * k) + 'px'; h.style.height = (SH * k) + 'px'; });
            };
            fitAll(); s.fit = fitAll;
            if (!slidePaths.length) host.innerHTML = '<div class="p-6 text-sm text-gray-500 text-center">No slides were found in this file.</div>';
          } catch (err) {
            if (!convoDocViewerState || convoDocViewerState.url !== s.url) return;
            convoDocViewerState.status = 'error';
            convoDocViewerState.error = (err && err.message) ? err.message : 'Could not open this presentation.';
            renderConvoDocViewer();
          }
        }

        function renderConvoDocViewer(){
          const existing = document.getElementById('convo-doc-viewer');
          if (!convoDocViewerState) { if (existing) existing.remove(); return; }
          const html = convoDocViewerHTML();
          if (existing) existing.outerHTML = html;
          else document.body.insertAdjacentHTML('beforeend', html);
        }

        function closeConvoDocViewer(fromPopState){
          if (convoDocViewerState && convoDocViewerState.objectUrls) convoDocViewerState.objectUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
          convoDocViewerState = null;
          const el = document.getElementById('convo-doc-viewer');
          if (el) el.remove();
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }

        function convoDocViewerHTML(){
          const s = convoDocViewerState;
          let body;
          if (s.status === 'loading') {
            body = `<div class="flex-1 flex items-center justify-center text-gray-400 text-sm">Opening document&hellip;</div>`;
          } else if (s.status === 'error') {
            body = `
              <div class="flex-1 flex flex-col items-center justify-center gap-3 text-center px-8">
                <div class="text-gray-500 text-sm">${escapeHtml(s.error || 'Could not open this file.')}</div>
                <button onclick="convoDownloadDocument('${encUriArg(s.url)}','${encUriArg(s.name)}')" class="text-[13px] font-semibold px-4 py-2 rounded-full" style="background:rgba(10,37,64,0.08);color:${NAVY};">Download instead</button>
              </div>`;
          } else if (s.kind === 'docx') {
            body = `<div class="flex-1 overflow-auto doc-viewer-scroll" id="doc-viewer-docx"><div class="p-6 text-sm text-gray-500 text-center">Opening document&hellip;</div></div>`;
          } else if (s.kind === 'pptx') {
            body = `<div class="flex-1 overflow-auto doc-viewer-scroll" id="doc-viewer-pptx"><div class="p-6 text-sm text-gray-500 text-center">Opening presentation&hellip;</div></div>`;
          } else if (s.kind === 'text') {
            body = `<div class="flex-1 overflow-y-auto px-5 py-4"><pre class="text-[13px] whitespace-pre-wrap font-sans">${escapeHtml(s.text)}</pre></div>`;
          } else if (s.kind === 'pdf') {
            body = `<div class="flex-1 overflow-auto doc-viewer-scroll px-1 py-3 flex flex-col items-center gap-2" id="doc-viewer-pdf-pages"></div>`;
          } else {
            body = `<div class="flex-1 flex items-center justify-center text-gray-400 text-sm">Preview not available.</div>`;
          }
          return `
            <div id="convo-doc-viewer" class="fixed inset-0 bg-white flex flex-col" style="z-index:200;">
              <div class="flex items-center gap-2.5 px-4 py-3 border-b border-gray-100 flex-shrink-0" style="padding-top:calc(env(safe-area-inset-top, 0px) + 12px);">
                <button onclick="closeConvoDocViewer()" aria-label="Back to chat" class="w-10 h-10 flex items-center justify-center flex-shrink-0 -ml-2">${IconBold ? IconBold('back','w-6 h-6') : Icon('back','w-5 h-5')}</button>
                <span class="flex-1 min-w-0 font-semibold text-[14px] truncate">${escapeHtml(s.name)}</span>
                ${/\.(docx|xlsx|xlsm|xls|csv|ods|pptx)$/i.test(s.name || '') && window.LW ? `<button onclick="LW.importChatFile('${encUriArg(s.url)}','${encUriArg(s.name)}')" class="cv-editlive-h">Edit live</button>` : ''}
                <button onclick="convoDownloadDocument('${encUriArg(s.url)}','${encUriArg(s.name)}')" class="hdr-circ w-10 h-10 flex items-center justify-center flex-shrink-0" aria-label="Download">${Icon('download','w-6 h-6')}</button>
              </div>
              ${body}
            </div>`;
        }

        function convoVideoAttachmentsHTML(videos){
          if (!videos || !videos.length) return '';
          return `
            <div class="flex flex-col gap-1.5">
              ${videos.map(f => {
                const src = f.url || (f.file ? URL.createObjectURL(f.file) : '');
                if (!src) return '';
                const name = f.name || 'video.mp4';
                return `<div class="relative" style="max-width:220px;width:100%;">
                  <video preload="metadata" muted playsinline disablepictureinpicture controlslist="nodownload noremoteplayback nofullscreen noplaybackrate" oncontextmenu="return false;" src="${escapeHtml(src)}" onclick="openConvoVideoViewer('${encUriArg(src)}')" class="cursor-pointer" style="max-width:220px;max-height:280px;width:100%;border-radius:16px;display:block;object-fit:cover;"></video>
                  <div onclick="openConvoVideoViewer('${encUriArg(src)}')" class="absolute" style="top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;pointer-events:none;">
                    <div style="width:44px;height:44px;border-radius:9999px;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M8 5v14l11-7z"/></svg></div>
                  </div>
                </div>`;
              }).join('')}
            </div>`;
        }

        function convoReadTicksHTML(m){
          if (isMsgGone(m) || m.ghost || convoFileLost(m)) return '';
          if (!m.id) return `<span class="flex-shrink-0" style="color:#9ca3af;">${Icon('checkSingle','w-3.5 h-3.5')}</span>`;
          const color = m.read ? '#34b7f1' : '#9ca3af';
          return `<span class="flex-shrink-0" style="color:${color};" title="${m.read ? 'Read' : 'Delivered'}">${Icon('checkDouble','w-3.5 h-3.5')}</span>`;
        }

        function openConvoImageViewer(encodedSrc, onlyBack){
          closeConvoImageViewer();
          const rawSrc = decodeURIComponent(encodedSrc);
          // Photos from a chat's Media tab open as a gallery: arrows on the sides, swipe, or the arrow keys move between them.
          // Viewers opened from anywhere else (onlyBack) show the one picture.
          let list = [rawSrc];
          if (!onlyBack && Array.isArray(window.__cmGallery) && window.__cmGallery.indexOf(rawSrc) > -1) list = window.__cmGallery.slice();
          let idx = Math.max(0, list.indexOf(rawSrc));
          const modal = document.createElement('div');
          modal.id = 'convoImageViewerModal';
          modal.className = 'fixed inset-0 z-50 flex items-center justify-center';
          modal.style.background = '#000';
          modal.style.touchAction = 'pan-y';
          modal.onclick = () => closeConvoImageViewer();
          const arrow = (side) => `<button type="button" data-nav="${side}" aria-label="${side === 'prev' ? 'Previous photo' : 'Next photo'}" class="absolute flex items-center justify-center text-white" style="top:50%;${side === 'prev' ? 'left' : 'right'}:16px;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.16);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);z-index:2;"><span style="display:inline-flex;${side === 'prev' ? '' : 'transform:rotate(180deg);'}">${IconBold('back','w-5 h-5')}</span></button>`;
          modal.innerHTML = `
            <button onclick="event.stopPropagation();closeConvoImageViewer()" aria-label="Back" class="absolute top-0 left-0 w-11 h-11 flex items-center justify-center text-white" style="margin:calc(env(safe-area-inset-top, 12px) + 12px) 0 0 8px;z-index:2;">${IconBold('back','w-6 h-6')}</button>
            ${list.length > 1 ? arrow('prev') + arrow('next') + '<div data-count style="position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);text-align:center;color:rgba(255,255,255,.8);font-size:13px;font-weight:600;pointer-events:none;"></div>' : ''}
            <img alt="" onclick="event.stopPropagation();" style="max-width:96vw;max-height:96vh;width:auto;height:auto;object-fit:contain;">`;
          document.body.appendChild(modal);
          const im = modal.querySelector('img');
          const prevB = modal.querySelector('[data-nav="prev"]'), nextB = modal.querySelector('[data-nav="next"]'), cnt = modal.querySelector('[data-count]');
          const show = (i) => {
            idx = i;
            const raw = list[idx];
            const src = chatMediaSrc(raw);
            im.src = src;
            if (src === raw && parseChatMediaUrl(raw)) {
              chatMediaResolve(raw).then(u => { if (list[idx] === raw && u && u !== im.getAttribute('src')) im.src = u; });
            }
            if (prevB) prevB.style.display = idx > 0 ? 'flex' : 'none';
            if (nextB) nextB.style.display = idx < list.length - 1 ? 'flex' : 'none';
            if (cnt) cnt.textContent = (idx + 1) + ' / ' + list.length;
          };
          const go = (d) => { const n = idx + d; if (n >= 0 && n < list.length) show(n); };
          if (prevB) prevB.onclick = (e) => { e.stopPropagation(); go(-1); };
          if (nextB) nextB.onclick = (e) => { e.stopPropagation(); go(1); };
          if (list.length > 1) {
            let x0 = null, y0 = 0;
            modal.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
            modal.addEventListener('touchend', (e) => {
              if (x0 === null) return;
              const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
            }, { passive: true });
            modal.__key = (e) => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); };
            document.addEventListener('keydown', modal.__key);
          }
          show(idx);
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeConvoImageViewer(fromPopState));
        }

        function closeConvoImageViewer(fromPopState){
          const modal = document.getElementById('convoImageViewerModal');
          if (!modal) return;
          if (modal.__key) document.removeEventListener('keydown', modal.__key);
          modal.remove();
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }

        function openConvoVideoViewer(encodedSrc){
          closeConvoVideoViewer();
          const rawSrc = decodeURIComponent(encodedSrc);
          // chat-media is private: use a signed link (cached) or fetch one if we don't have it yet.
          const src = chatMediaSrc(rawSrc);
          const modal = document.createElement('div');
          modal.id = 'convoVideoViewerModal';
          modal.className = 'fixed inset-0 z-50 flex items-center justify-center';
          modal.style.background = '#000';
          modal.onclick = () => closeConvoVideoViewer();
          modal.innerHTML = `
            <button onclick="event.stopPropagation();closeConvoVideoViewer()" aria-label="Back" class="absolute top-0 left-0 w-11 h-11 flex items-center justify-center text-white" style="margin:calc(env(safe-area-inset-top, 12px) + 12px) 0 0 8px;">${IconBold('back','w-6 h-6')}</button>
            <button onclick="event.stopPropagation();closeConvoVideoViewer()" aria-label="Close" class="absolute top-0 right-0 w-11 h-11 flex items-center justify-center text-white" style="margin:calc(env(safe-area-inset-top, 12px) + 12px) 12px 0 0;">${Icon('close','w-6 h-6')}</button>
            <video src="${escapeHtml(src)}" controls autoplay playsinline disablepictureinpicture controlslist="nodownload noremoteplayback noplaybackrate" onclick="event.stopPropagation();" style="max-width:96vw;max-height:96vh;width:auto;height:auto;object-fit:contain;"></video>`;
          document.body.appendChild(modal);
          if (src === rawSrc && parseChatMediaUrl(rawSrc)) {
            chatMediaResolve(rawSrc).then(u => {
              const v = modal.querySelector('video');
              if (v && u && u !== v.getAttribute('src')) v.src = u;
            });
          }
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeConvoVideoViewer(fromPopState));
        }

        function closeConvoVideoViewer(fromPopState){
          const modal = document.getElementById('convoVideoViewerModal');
          if (!modal) return;
          const video = modal.querySelector('video');
          if (video) { try { video.pause(); } catch (err) {} }
          modal.remove();
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }

        // ---- Message compose input (keyboard, autogrow, send) ----
        function updateConvoPreview(convoId, previewText){
          if (typeof previewText === 'string' && previewText.charAt(0) === '\u2063') previewText = meetingChatParse(previewText).body;
          const found = findConvoAndArray(convoId);
          if (found) {
            const [c] = found.arr.splice(found.idx, 1);
            c.preview = previewText; c.time = formatRequestTime(Date.now()); c._lastMsgAt = Date.now(); c.unread = false; c.read = true; c.unreadCount = 0; c.mentioned = false;
            c._lastMsgAt = Date.now();
            found.arr.unshift(c);
          }
          if (convoMeta[convoId]) convoMeta[convoId].preview = previewText;
          if (currentTab === 3) renderInboxTab();
          if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges();
        }

        let convoInputFocused = false;

        // Fills the strip between the composer and the keyboard with the chat's own background so
        // the inbox / black page never shows through
        function setConvoKbFiller(show){
          const stale = document.getElementById('convo-kb-filler'); // leftover from the earlier approach
          if (stale) stale.remove();
          const ov = document.getElementById('overlay');
          if (!ov) return;
          clearTimeout(window.__kbFillTimer);
          if (show) { ov.classList.add('kb-fill'); ov.classList.add('kb-fill-hold'); return; }
          // Hold the dark strip a moment after the keyboard closes, so the sliding-away animation never shows white
          ov.classList.remove('kb-fill');
          if (!ov.classList.contains('kb-fill-hold')) return;
          window.__kbFillTimer = setTimeout(() => { const o = document.getElementById('overlay'); if (o) o.classList.remove('kb-fill-hold'); }, 600);
        }

        function syncConvoKeyboardInset(){
          const ov = document.getElementById('overlay');
          if (!ov || ov.classList.contains('hidden')) { setConvoKbFiller(false); return; }
          const classThreadOpen = !!document.getElementById('cm-input'); // class message thread shares this composer behaviour
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind !== 'conversation' && !classThreadOpen) {
            setConvoKbFiller(false);
            return;
          }
          const keyboardInset = getKeyboardInset(convoInputFocused);
          const keyboardLikelyOpen = keyboardInset > 0 || convoInputFocused;
          // On a computer the page has a fixed bottom edge in the CSS, so the emoji panel needs the stronger rule to lift the message box above it
          const emojiUp = keyboardLikelyOpen && typeof emojiDockedHeight !== 'undefined' && emojiDockedHeight > 0;
          ov.style.setProperty('bottom', (keyboardLikelyOpen ? keyboardInset : 0) + 'px', emojiUp ? 'important' : '');
          setConvoKbFiller(keyboardLikelyOpen);
          const composerWrap = document.getElementById('convo-composer-wrap');
          if (composerWrap) composerWrap.style.paddingBottom = (keyboardLikelyOpen ? 10 : 20) + 'px';
        }
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', syncConvoKeyboardInset);
          window.visualViewport.addEventListener('scroll', syncConvoKeyboardInset);
        }
        if (navigator.virtualKeyboard) {
          navigator.virtualKeyboard.addEventListener('geometrychange', syncConvoKeyboardInset);
        }

        function handleConvoInputFocus(){
          convoInputFocused = true;
          syncConvoKeyboardInset();
          // The keyboard takes a moment to slide up and report its real height
          [120, 300, 600].forEach(ms => setTimeout(() => {
            if (!convoInputFocused) return;
            syncConvoKeyboardInset();
            const log = document.getElementById('convo-log') || document.getElementById('cm-log');
            if (log) log.scrollTop = log.scrollHeight;
          }, ms));
        }

        function handleConvoInputBlur(){
          convoInputFocused = false;
          setTimeout(syncConvoKeyboardInset, 60);
        }

        function autoGrowConvoInput(el){
          el.style.height = 'auto';
          el.style.height = Math.min(el.scrollHeight, 120) + 'px';
          convoMainSync();
        }

        // One round button, like WhatsApp: mic while the box is empty, send once you type or attach something
        function convoMainHasContent(){
          const i = document.getElementById('convo-input');
          return !!((i && i.value.trim()) || (typeof pendingConvoAttachments !== 'undefined' && pendingConvoAttachments.length) || convoPendingVoice);
        }
        // A tag (@ and the name) is blue while you type. A typing box can only have one colour, so when there is a tag the same words are
        // drawn on top of it, letter for letter, and the box's own letters are hidden. Without a tag the box is left alone.
        const CONVO_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        function convoTagPaint(){
          const i = document.getElementById('convo-input'); if (!i) return;
          const html = i.value.indexOf('@') >= 0 ? convoMentionize(escapeHtml(i.value), false) : '', has = html.indexOf('cv-mention') >= 0;
          let d = i._tags;
          if (!has) { if (d) d.style.display = 'none'; i.classList.remove('cv-tagging'); return; }
          if (!d || !d.isConnected) {
            d = i._tags = document.createElement('div'); d.className = 'cv-tags'; d.setAttribute('aria-hidden', 'true'); i.insertAdjacentElement('afterend', d);
            i.addEventListener('scroll', () => { d.scrollTop = i.scrollTop; }, { passive: true });
            if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (i.isConnected && i.classList.contains('cv-tagging')) convoTagPaint(); }).observe(i);
          }
          i.classList.remove('cv-tagging');
          const c = getComputedStyle(i), x = CONVO_IOS ? 3 : 0;   // iPhones keep 3px of their own on each side of a typing box
          ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontKerning', 'fontFeatureSettings', 'fontVariantLigatures', 'letterSpacing', 'wordSpacing', 'lineHeight', 'textIndent', 'textAlign', 'textRendering', 'tabSize', 'direction', 'color', 'paddingTop', 'paddingBottom'].forEach(k => { d.style[k] = c[k]; });
          d.style.paddingLeft = (parseFloat(c.paddingLeft) + x) + 'px'; d.style.paddingRight = (parseFloat(c.paddingRight) + x) + 'px';
          const op = i.offsetParent, ir = i.getBoundingClientRect(), pr = op ? op.getBoundingClientRect() : { left: 0, top: 0 };   // exact, not rounded to a whole pixel
          d.style.left = (ir.left - pr.left - (op ? op.clientLeft : 0) + (op ? op.scrollLeft : 0) + i.clientLeft) + 'px'; d.style.top = (ir.top - pr.top - (op ? op.clientTop : 0) + (op ? op.scrollTop : 0) + i.clientTop) + 'px';
          d.style.width = i.clientWidth + 'px'; d.style.height = i.clientHeight + 'px'; d.style.display = 'block';
          i.style.setProperty('--cv-ink', c.color);
          if (d._h !== html) { d.innerHTML = html + '\u200b'; d._h = html; }
          i.classList.add('cv-tagging'); d.scrollTop = i.scrollTop;
        }
        function convoMainSync(){
          try { convoTagPaint(); } catch (e) {}
          const b = document.getElementById('convo-mic-btn');
          if (!b) return;
          const has = convoMainHasContent();
          const mode = has ? 'send' : 'mic';
          if (b.dataset.mode !== mode) {
            b.dataset.mode = mode;
            b.innerHTML = Icon(has ? 'send' : 'mic', 'w-6 h-6');
            b.title = has ? 'Send' : 'Record a voice note';
          }
          const cam = document.getElementById('convo-camera-btn');
          if (cam) cam.style.display = has ? 'none' : 'flex';
        }
        function convoMainAction(){
          if (convoMicSuppressClick) { convoMicSuppressClick = false; return; }
          if (convoMainHasContent()) handleConvoSendTap();
          else if (convoRecording) toggleConvoVoiceNote();   // already recording (locked): the button still stops it
          else flashConvoMicMessage('Hold to record, release to send');   // a plain tap never records: hold the mic
          setTimeout(convoMainSync, 0);
        }


        /* ---- Voice notes, WhatsApp logic ----
           Press and hold the mic: it records while you hold.  Release to send.  Slide left to cancel.  Slide up to lock
           (the recording carries on hands-free in the panel with Delete, Pause and Send).  A quick tap does nothing but show the hint.  Holding for less than a second is treated as a mistake and is thrown away. */
        const CONVO_HOLD_MS = 220, CONVO_CANCEL_PX = 110, CONVO_LOCK_PX = 90, CONVO_MIN_VOICE_MS = 800;
        let convoHold = null;

        function convoRecEnsureCss(){
          if (document.getElementById('convo-rec-hold-css')) return;
          const s = document.createElement('style'); s.id = 'convo-rec-hold-css';
          s.textContent = '@keyframes convoRecBlink{0%,100%{opacity:1}50%{opacity:.25}}' +
            '@keyframes convoRecNudge{0%,100%{transform:translateX(0)}50%{transform:translateX(-5px)}}' +
            '#convo-rec-hold .cr-slide svg{animation:convoRecNudge 1.4s ease-in-out infinite}';
          document.head.appendChild(s);
        }
        function convoRecShowHold(){
          const wrap = document.getElementById('convo-composer-wrap'); if (!wrap) return;
          convoRecEnsureCss();
          const row = wrap.querySelector(':scope > div.wa-row'); if (!row) return;
          const pill = row.querySelector('.wa-pill'); if (pill) pill.style.display = 'none';
          const dk = convoRecIsDark(), mic = document.getElementById('convo-mic-btn');
          if (!document.getElementById('convo-rec-hold')) {
            const secs = Math.floor(convoRecElapsed() / 1000);
            const h = document.createElement('div');
            h.id = 'convo-rec-hold'; h.className = 'wa-pill convo-composer-pill';
            h.style.cssText = 'flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:0 16px;';
            h.innerHTML = '<span style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;color:#ef4444;flex-shrink:0;animation:convoRecBlink 1s ease-in-out infinite;"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 14.5a3.5 3.5 0 0 0 3.5-3.5V5.5a3.5 3.5 0 0 0-7 0V11a3.5 3.5 0 0 0 3.5 3.5Z"/><path d="M18 11a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.92V19H9.5a1 1 0 1 0 0 2h5a1 1 0 1 0 0-2H13v-2.08A6 6 0 0 0 18 11Z"/></svg></span>' +
              '<span id="convo-rec-time" style="font-weight:400;font-size:16px;min-width:38px;font-variant-numeric:tabular-nums;color:' + (dk ? 'rgba(255,255,255,.9)' : '#111827') + ';">' + formatCallTime(secs) + '</span>' +
              '<span id="convo-rec-slide" class="cr-slide" style="flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:4px;font-size:14px;white-space:nowrap;color:' + (dk ? 'rgba(255,255,255,.6)' : '#6b7280') + ';">' +
              '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Slide to cancel</span>';
            row.insertBefore(h, mic);
          }
          if (mic) {
            mic.style.setProperty('background', '#1e90ff', 'important'); mic.style.setProperty('color', '#fff', 'important');
            mic.style.transition = 'transform .15s ease'; mic.style.transform = 'scale(1.45)'; mic.style.position = 'relative'; mic.style.zIndex = '3';
          }
          if (!document.getElementById('convo-rec-lock') && mic) {
            const r = mic.getBoundingClientRect(), L = document.createElement('div');
            L.id = 'convo-rec-lock';
            L.style.cssText = 'position:fixed;z-index:100000;width:40px;height:92px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:space-around;padding:10px 0;box-sizing:border-box;pointer-events:none;' +
              'left:' + Math.round(r.left + r.width / 2 - 20) + 'px;top:' + Math.round(r.top - 130) + 'px;background:' + (dk ? '#2a2a2a' : '#ffffff') + ';color:' + (dk ? '#f2f2f2' : '#54656f') + ';box-shadow:0 4px 18px rgba(0,0,0,.18);' +
              'opacity:0;transform:translateY(16px);transition:opacity .15s ease,transform .18s ease,height .1s linear;';
            L.innerHTML = '<svg id="convo-rec-lock-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></svg>' +
              '<svg id="convo-rec-lock-up" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
            document.body.appendChild(L);
            requestAnimationFrame(() => { L.style.opacity = '1'; L.style.transform = 'none'; });
          }
        }
        function convoRecClearHold(){
          const h = document.getElementById('convo-rec-hold'); if (h) h.remove();
          const L = document.getElementById('convo-rec-lock'); if (L) L.remove();
          const wrap = document.getElementById('convo-composer-wrap');
          const pill = wrap && wrap.querySelector(':scope > div.wa-row .wa-pill');
          if (pill && !document.getElementById('convo-rec-panel')) pill.style.display = '';
          const mic = document.getElementById('convo-mic-btn');
          if (mic) { mic.style.removeProperty('background'); mic.style.removeProperty('color'); mic.style.transition = ''; mic.style.transform = ''; mic.style.position = ''; mic.style.zIndex = ''; }
        }

        function convoMicHoldMove(dx, dy){
          const mic = document.getElementById('convo-mic-btn'); if (!mic || !convoHold) return;
          const g = convoHold;
          if (!g.axis && Math.hypot(dx, dy) > 10) g.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          const x = g.axis === 'x' ? Math.min(0, dx) : 0, y = g.axis === 'y' ? Math.min(0, dy) : 0;
          mic.style.transition = 'none'; mic.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(1.45)';
          const sl = document.getElementById('convo-rec-slide');
          if (sl) { sl.style.transform = 'translateX(' + (x * 0.6) + 'px)'; sl.style.opacity = String(Math.max(0, 1 - (-x) / (CONVO_CANCEL_PX * 0.8))); }
          const L = document.getElementById('convo-rec-lock');
          if (L) { const p = Math.min(1, -y / CONVO_LOCK_PX); L.style.transition = 'none'; L.style.height = (92 - 34 * p) + 'px'; L.style.transform = 'translateY(' + (-y * 0.5) + 'px)'; }
          if (x <= -CONVO_CANCEL_PX) convoMicHoldFinish('cancel');
          else if (y <= -CONVO_LOCK_PX) convoMicHoldFinish('lock');
        }
        function convoMicHoldFinish(how){
          const g = convoHold; if (!g || g.done) return;
          g.done = true;
          if (window.haptic) window.haptic(10); else { try { navigator.vibrate && navigator.vibrate(10); } catch (e) {} }
          if (how === 'lock') {
            /* locked: the recording carries on hands-free in the usual panel */
            convoRecHold = false;
            const L = document.getElementById('convo-rec-lock');
            if (L) { const ic = document.getElementById('convo-rec-lock-ic'); if (ic) ic.innerHTML = '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'; setTimeout(() => { if (L.isConnected) L.remove(); }, 160); }
            convoRecShowPanel();
          } else if (how === 'cancel') {
            convoRecHold = false; stopConvoVoiceNote(false);
          } else {
            /* released: send, unless it was only a brush of the button */
            if (convoRecElapsed() < CONVO_MIN_VOICE_MS) { convoRecHold = false; stopConvoVoiceNote(false); setTimeout(() => flashConvoMicMessage('Hold to record, release to send'), 120); }
            else { convoRecHold = false; stopConvoVoiceNote(true); }
          }
        }

        document.addEventListener('pointerdown', (e) => {
          const mic = e.target.closest && e.target.closest('#convo-mic-btn');
          if (!mic || mic.dataset.mode !== 'mic' || convoRecording || convoPendingVoice || e.button > 0) return;
          const g = convoHold = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: '', started: false, starting: false, up: false, done: false, timer: 0 };
          try { mic.setPointerCapture(e.pointerId); } catch (x) {}
          g.timer = setTimeout(async () => {
            if (convoHold !== g || g.up) return;
            g.started = true; g.starting = true; convoMicSuppressClick = true;
            convoRecHold = true;
            await toggleConvoVoiceNote();
            g.starting = false;
            if (!convoRecording) { convoRecHold = false; convoRecClearHold(); convoHold = null; return; }
            if (window.haptic) window.haptic(8);
            /* let go while the browser was still asking for the microphone: carry on as a locked recording */
            if (g.up && !g.done) { g.done = true; convoRecHold = false; convoRecShowPanel(); }
          }, CONVO_HOLD_MS);
        });
        document.addEventListener('pointermove', (e) => {
          const g = convoHold; if (!g || e.pointerId !== g.id) return;
          if (!g.started) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 14) { clearTimeout(g.timer); convoHold = null; } return; }
          if (g.starting || g.done) return;
          convoMicHoldMove(e.clientX - g.x, e.clientY - g.y);
        });
        function convoMicPointerEnd(e, cancelled){
          const g = convoHold; if (!g || e.pointerId !== g.id) return;
          g.up = true; clearTimeout(g.timer);
          if (!g.started) { convoHold = null; return; }          /* a quick tap: the normal click starts a locked recording */
          setTimeout(() => { convoMicSuppressClick = false; }, 450);
          if (g.starting) return;                                  /* still waiting for the microphone */
          if (!g.done) convoMicHoldFinish(cancelled ? 'cancel' : 'send');
          convoHold = null;
        }
        document.addEventListener('pointerup', (e) => convoMicPointerEnd(e, false));
        document.addEventListener('pointercancel', (e) => convoMicPointerEnd(e, true));

        function sendConvoMessage(){
          if (window.CW && !CW.guard(activeConvoId, 'messages')) return;
          if (window.haptic) window.haptic(6);
          closeConvoMentionPop();
          const inputEl = document.getElementById('convo-input');
          let text = inputEl ? inputEl.value.trim() : '';
          const plainText = text;
          if (text && convoReply && convoReply.convoId === activeConvoId) {
            const pre = '\u2063' + convoReply.name + '\u2063' + convoReply.text + '\u2063';
            text = pre + text.slice(0, Math.max(1, 4000 - pre.length));
          }
          if (convoReply) { convoReply = null; convoShowReply(); }
          const attachmentsForUpload = pendingConvoAttachments;
          // Keep `file` on the locally-echoed attachment (not just dataUrl) so non-image attachments
          const attachments = attachmentsForUpload.map(f => ({ name: f.name, type: f.type, dataUrl: f.dataUrl, file: f.file, size: (f.file && f.file.size) || f.size || 0 }));
          if (!text && !attachments.length) return;
          if (!activeConvoId) return;
          convoStoppedTypingNow();
          pendingConvoAttachments = [];
          const message = { from: 'me', text, attachments, time: Date.now(), read: false, localId: 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };
          conversationMessages[activeConvoId].push(message);
          if (inputEl) { inputEl.value = ''; inputEl.style.height = 'auto'; }
          const log = document.getElementById('convo-log');
          if (log) { log.innerHTML = convoLogHTML(); log.scrollTop = log.scrollHeight; }
          const strip = document.getElementById('convo-attach-strip');
          if (strip) { strip.innerHTML = convoAttachStripHTML(); convoAttachFit(); setTimeout(convoAttachFit, 60); }
          queueSaveUserState();
          const convoIdAtSend = activeConvoId;
          const isPhoto = attachments.length && attachments[0].type && attachments[0].type.startsWith('image/');
          updateConvoPreview(convoIdAtSend, plainText || (isPhoto ? '📷 Photo' : (attachments.length ? `📎 ${attachments[0].name}` : 'Attachment')));

          const meta = convoMeta[convoIdAtSend];
          (async () => {
            let uploaded = [];
            if (attachmentsForUpload.length && meta && (meta.otherUserId || (meta.icon === 'users' && Array.isArray(meta.members)))) {
              uploaded = await uploadConvoAttachmentsToStorage(attachmentsForUpload, convoIdAtSend);
              if (attachmentsForUpload.length && !uploaded.length) {
                message.attachments.forEach(a => { if (!a.url) a.failed = true; });
                if (!text) message.unsent = true;   // with words, the words still go and only the file is marked
                refreshConvoLogIfOpen(convoIdAtSend); queueSaveUserState();
              } else if (uploaded.length) {
                // Swap the local blob-only attachments for the real uploaded ones (which have a permanent
                // `url`) so the bubble keeps rendering correctly after the object URL above is gone, and
                message.attachments = uploaded;
                queueSaveUserState();
                refreshConvoLogIfOpen(convoIdAtSend);
              }
            }
            if (meta && meta.otherUserId) {
              if (text || uploaded.length) {
                const id = await sendMessageRemote(convoIdAtSend, meta.otherUserId, text, null, null, uploaded, message.localId);
                if (id) {
                  message.id = id;
                  refreshConvoLogIfOpen(convoIdAtSend);
                }
              }
            } else if (meta && meta.icon === 'users' && Array.isArray(meta.members) && (text || uploaded.length)) {
              const recipients = meta.members.filter(m => !m.mine && m.otherUserId);
              const results = await Promise.all(recipients.map(m =>
                sendMessageRemote(convoIdAtSend, m.otherUserId, text, null, null, uploaded, message.localId)
              ));
              const failedCount = results.filter(id => !id).length;
              const sentId = results.filter(Boolean)[0];
              if (sentId) { message.id = sentId; refreshConvoLogIfOpen(convoIdAtSend); }
              if (failedCount > 0) {
                // Previously this failure was silent (just a console.warn inside sendMessageRemote), so a
                // message could sit there looking "sent" locally while other members never actually
                pushInAppNotification(
                  'Message may not have sent',
                  failedCount === recipients.length
                    ? "This message didn't sync to anyone else in the collaboration. Check your connection and try again."
                    : `This message didn't reach ${failedCount} of ${recipients.length} member${recipients.length === 1 ? '' : 's'}.`
                );
              }
            }
          })();
        }

        let callState = { convoId: null, type: 'audio', connected: false, seconds: 0, muted: false, speaker: false, camOff: false, mediaError: null, statusOverride: null, pendingRingTargets: null };
        let callRingTimeout = null;
        let callAnswerTimeout = null;
        let callTickInterval = null;
        let callLocalStream = null; 

        let callPeers = {};
        let callChannel = null;
        let myCallPeerId = null;
        let myCallUserId = null;

        const RTC_ICE_SERVERS = {
          iceServers: [
            { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
            { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
            { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
            { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
          ]
        };

        // ---- Voice/video call: WebRTC peer connection setup ----
        function newCallPeerId(){
          return Math.random().toString(36).slice(2) + Date.now().toString(36);
        }

        function isGroupCallConvo(id){
          const meta = convoMeta[id || callState.convoId];
          return !!(meta && meta.icon === 'users');
        }

        async function startCall(id, type, answering, opts){
          if (!id) return;
          if (!answering && window.CW && !CW.guard(id, 'calls')) return;
          // No Internet: the call screen never opens, the person just gets the notification
          if (typeof blockIfOffline === 'function' && blockIfOffline()) return;
          // Only accepted connections can be called. Calling someone you're not connected to rings
          // normally for you but silent for them. They just get a "tried to reach you" notification.
          // The screen opens straight away; whether the person is an accepted connection is checked
          // alongside the mic/camera set-up and only decides whether the ring is silent.
          let silentRingP = Promise.resolve(false);
          if (!answering && callNeedsConnection(id, convoMeta[id])) {
            silentRingP = Promise.resolve(isAcceptedConnectionWith(convoMeta[id].otherUserId)).then(a => !a).catch(() => false);
          }
          clearCallTimers();
          stopCallLocalStream();
          teardownCallSignaling();
          groupCallFullscreenId = null;
          groupCallSpotlightId = null;
          callSheetOpen = false;
          callState = { callDir: answering ? 'in' : 'out', convoId: id, type, connected: false, seconds: 0, muted: false, speaker: false, camOff: !!(opts && opts.camOff), mediaError: null, statusOverride: null, pendingRingTargets: null };
          if (opts && opts.micOff) callState.muted = true;
          openOverlay('call');
          refreshConvoAvatarFromProfile(id);

          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            try {
              callLocalStream = await navigator.mediaDevices.getUserMedia({
                video: type === 'video' ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } } : false,
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
              });
              if (callState.convoId !== id) { stopCallLocalStream(); return; }
              applyCallTrackStates();
            } catch (err) {
              callState.mediaError = (err && err.name === 'NotAllowedError')
                ? 'Camera/mic access was denied'
                : 'Camera/mic unavailable';
            }
          } else {
            callState.mediaError = 'Camera/mic not supported in this browser';
          }

          const preScreen = document.getElementById('call-screen');
          if (preScreen) preScreen.outerHTML = callHTML();
          attachCallLocalVideo();

          if (isMeetingConvo(id)) {
            // Meetings never ring anyone: you are in the room as soon as you join
            callState.connected = true;
            startCallClock();
            scheduleMeetingAutoEnd();
            const meetingScreen = document.getElementById('call-screen');
            if (meetingScreen) meetingScreen.outerHTML = callHTML();
            attachCallLocalVideo();
          }

          let silentRing = false;
          try { silentRing = await silentRingP; } catch (e) {}
          if (callState.convoId !== id) return;
          const sb = getSupabaseClient();
          if (sb) {
            joinCallSignaling(id, sb);
            if (!answering) {
              const meta = convoMeta[id];
              const isGroup = meta && meta.icon === 'users';
              if (isGroup) {
                const ringTargets = (meta.members || []).filter(m => !m.mine && m.otherUserId && (!(opts && Array.isArray(opts.ringUserIds)) || opts.ringUserIds.indexOf(m.otherUserId) !== -1));
                if (ringTargets.length) {
                  callState.pendingRingTargets = new Set(ringTargets.map(m => m.otherUserId));
                  ringTargets.forEach(m => sendCallRing(id, type, m.otherUserId));
                  const ringingConvoId = id;
                  callAnswerTimeout = setTimeout(() => {
                    if (callState.convoId !== ringingConvoId || callState.connected) return;
                    callState.statusOverride = 'No answer';
                    logCallEvent(ringingConvoId, `${type === 'video' ? 'Video' : 'Voice'} call, no answer`, 'out');
                    const screen = document.getElementById('call-screen');
                    if (screen) screen.outerHTML = callHTML();
                    setTimeout(() => endCall(), 1400);
                  }, 120000);
                } else {
                  console.warn('startCall: collaboration ' + id + ' has no other members with a linked backend account -- nobody was rung.');
                  callState.statusOverride = 'Not available to call';
                  const screen = document.getElementById('call-screen');
                  if (screen) screen.outerHTML = callHTML();
                }
              } else if (meta && meta.otherUserId) {
                callState.pendingRingTargets = new Set([meta.otherUserId]);
                sendCallRing(id, type, meta.otherUserId, silentRing);
                const ringingConvoId = id;
                callAnswerTimeout = setTimeout(() => {
                  if (callState.convoId !== ringingConvoId || callState.connected) return;
                  sendCallResponse(ringingConvoId, meta.otherUserId, 'missed');
                  callState.statusOverride = 'No answer';
                  logCallEvent(ringingConvoId, `${type === 'video' ? 'Video' : 'Voice'} call, no answer`, 'out');
                  const screen = document.getElementById('call-screen');
                  if (screen) screen.outerHTML = callHTML();
                  setTimeout(() => endCall(), 1400);
                }, 120000);
              } else {
                console.warn('startCall: no otherUserId on convoMeta[' + id + '] -- nobody was rung, this conversation has no linked backend user.');
                callState.statusOverride = 'Not available to call';
                const screen = document.getElementById('call-screen');
                if (screen) screen.outerHTML = callHTML();
              }
            }
          } else {
            callRingTimeout = setTimeout(() => {
              callState.connected = true;
              const log = document.getElementById('call-screen');
              if (log) log.outerHTML = callHTML();
              attachCallLocalVideo();
              startCallClock();
            }, 1800);
          }
        }

        function startCallClock(){
          if (callTickInterval) return;
          callTickInterval = setInterval(() => {
            callState.seconds++;
            const timerEl = document.getElementById('call-timer');
            if (timerEl) timerEl.textContent = formatCallTime(callState.seconds);
            updateMinimizedCallBanner();
          }, 1000);
        }

        let callMinimized = false;

        // ---- Dragging the minimized call banner --------------------------------------------
        let callBannerPos = null;
        let callBannerDrag = null;
        let callBannerJustDragged = false;
        const CALL_BANNER_COMPACT_WIDTH = 250;
        const CALL_BANNER_DRAG_THRESHOLD = 6;

        function clampCallBannerPos(left, top, width, height){
          const pad = 8;
          const maxLeft = Math.max(pad, window.innerWidth - width - pad);
          const maxTop = Math.max(pad, window.innerHeight - height - pad);
          return { left: Math.min(Math.max(left, pad), maxLeft), top: Math.min(Math.max(top, pad), maxTop) };
        }

        // Re-applies a remembered dropped position/size to the banner
        function applyCallBannerPos(){
          const banner = document.getElementById('call-minimized-banner');
          if (!banner || !callBannerPos) return;
          banner.classList.add('cmb-compact');
          banner.style.setProperty('width', callBannerPos.width + 'px', 'important');
          banner.style.setProperty('max-width', callBannerPos.width + 'px', 'important');
          banner.style.setProperty('left', callBannerPos.left + 'px', 'important');
          banner.style.setProperty('top', callBannerPos.top + 'px', 'important');
          banner.style.setProperty('right', 'auto', 'important');
          banner.style.setProperty('margin', '0', 'important');
        }

        // Clears any remembered dropped position, restoring the banner to the default full-width
        // top bar the next time it's shown (used when a call ends)
        function resetCallBannerPos(){
          callBannerPos = null;
          const banner = document.getElementById('call-minimized-banner');
          if (!banner) return;
          banner.classList.remove('cmb-compact');
          ['width','max-width','left','top','right','margin'].forEach(prop => banner.style.removeProperty(prop));
        }

        // Pressing anywhere on the banner except its three action buttons can start a drag.
        // The pointer is NOT captured by the banner: capturing it sent the click to the banner itself
        // instead of the name/timer row, so on desktop (mouse) tapping the minimized call did nothing.
        // Move/up are listened for on the document instead, so a tap still reaches the row and opens the call.
        function callBannerDragStart(e){
          if (e.target.closest('button')) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          const banner = document.getElementById('call-minimized-banner');
          if (!banner) return;
          if (callBannerDrag) callBannerDragEnd();
          callBannerJustDragged = false;
          const rect = banner.getBoundingClientRect();
          callBannerDrag = {
            pointerId: e.pointerId,
            startX: e.clientX, startY: e.clientY,
            originLeft: rect.left, originTop: rect.top, originHeight: rect.height,
            moved: false
          };
          document.addEventListener('pointermove', callBannerDragMove);
          document.addEventListener('pointerup', callBannerDragEnd);
          document.addEventListener('pointercancel', callBannerDragEnd);
        }

        function callBannerDragMove(e){
          if (!callBannerDrag || e.pointerId !== callBannerDrag.pointerId) return;
          const dx = e.clientX - callBannerDrag.startX;
          const dy = e.clientY - callBannerDrag.startY;
          if (!callBannerDrag.moved && Math.hypot(dx, dy) < CALL_BANNER_DRAG_THRESHOLD) return;
          const banner = document.getElementById('call-minimized-banner');
          if (!banner) return;
          if (!callBannerDrag.moved) {
            callBannerDrag.moved = true;
            callBannerJustDragged = true;
            // First real movement: shrink from the full-width bar into a small card so it has
            // somewhere to go, instead of staying pinned edge to edge
            banner.classList.add('cmb-compact');
            banner.style.setProperty('width', CALL_BANNER_COMPACT_WIDTH + 'px', 'important');
            banner.style.setProperty('max-width', CALL_BANNER_COMPACT_WIDTH + 'px', 'important');
            banner.style.setProperty('right', 'auto', 'important');
            banner.style.setProperty('margin', '0', 'important');
          }
          const clamped = clampCallBannerPos(
            callBannerDrag.originLeft + dx,
            callBannerDrag.originTop + dy,
            CALL_BANNER_COMPACT_WIDTH,
            callBannerDrag.originHeight
          );
          banner.style.setProperty('left', clamped.left + 'px', 'important');
          banner.style.setProperty('top', clamped.top + 'px', 'important');
          callBannerPos = { left: clamped.left, top: clamped.top, width: CALL_BANNER_COMPACT_WIDTH };
        }

        function callBannerDragEnd(e){
          document.removeEventListener('pointermove', callBannerDragMove);
          document.removeEventListener('pointerup', callBannerDragEnd);
          document.removeEventListener('pointercancel', callBannerDragEnd);
          const wasDrag = !!(callBannerDrag && callBannerDrag.moved);
          callBannerDrag = null;
          // The click that follows a drag must not open the call; clear the flag right after it, so the NEXT tap works
          if (wasDrag) setTimeout(() => { callBannerJustDragged = false; }, 80);
        }

        // Keeps a dropped banner on screen if the viewport changes size (e.g. rotating the device)
        // instead of letting it get stranded off-screen
        window.addEventListener('resize', () => {
          if (!callBannerPos) return;
          const banner = document.getElementById('call-minimized-banner');
          if (!banner || banner.classList.contains('hidden')) return;
          const clamped = clampCallBannerPos(callBannerPos.left, callBannerPos.top, callBannerPos.width, banner.getBoundingClientRect().height);
          callBannerPos.left = clamped.left; callBannerPos.top = clamped.top;
          banner.style.setProperty('left', clamped.left + 'px', 'important');
          banner.style.setProperty('top', clamped.top + 'px', 'important');
        });

        // The name/timer row's click handler
        function callBannerRowClick(e){
          if (callBannerJustDragged) { callBannerJustDragged = false; e.preventDefault(); e.stopPropagation(); return; }
          resumeCall();
        }

        function minimizeCall(fromPopState){
          if (!callState.convoId) { closeOverlay(fromPopState); return; }
          callMinimized = true;
          const bgAudio = document.getElementById('call-bg-audio');
          if (bgAudio) {
            const firstStream = Object.values(callPeers).find(e => e.stream);
            bgAudio.srcObject = firstStream ? firstStream.stream : null;
          }
          currentOverlayKind = null;
          updateUtilityNavActive();
          const ov = document.getElementById('overlay');
          if (ov) { ov.classList.add('hidden'); ov.classList.remove('kb-fill','kb-fill-hold'); ov.innerHTML = ''; ov.style.top = OVERLAY_TOP; ov.style.bottom = '0'; ov.style.paddingTop = ''; }
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) { appShellEl.classList.remove('messaging-split'); appShellEl.classList.remove('call-fullscreen'); }
          if (typeof restoreRightPanelAfterCall === 'function') restoreRightPanelAfterCall();
          if (typeof restoreRightPanelAfterChat === 'function') restoreRightPanelAfterChat();
          resetBottomNav();
          const isClassroomTab = currentTab === 2;
          const bottomNavEl = document.getElementById('bottom-nav');
          const classroomNavEl = document.getElementById('classroom-nav');
          if (bottomNavEl) bottomNavEl.style.display = isClassroomTab ? 'none' : '';
          if (classroomNavEl) classroomNavEl.style.display = isClassroomTab ? '' : 'none';
          if (overlayHistoryPushed) {
            overlayHistoryPushed = false;
            if (!fromPopState) history.back();
          }
          if (currentTab === 2) { renderStudy(); openRightPanel('notes'); }
          if (currentTab === 3) applyDefaultRightPanel(3);
          const banner = document.getElementById('call-minimized-banner');
          if (banner) { banner.classList.remove('hidden'); updateMinimizedCallBanner(); applyCallBannerPos(); }
        }

        function resumeCall(){
          if (typeof lectureBannerActive === 'function' && lectureBannerActive() && !callMinimized) { resumeLecture(); return; }
          if (!callState.convoId) return;
          callMinimized = false;
          const banner = document.getElementById('call-minimized-banner');
          if (banner) banner.classList.add('hidden');
          const bgAudio = document.getElementById('call-bg-audio');
          if (bgAudio) bgAudio.srcObject = null;
          returnToCallScreen();
        }

        function returnToCallScreen(){
          if (!callState.convoId) { closeOverlay(); return; }
          openOverlay('call');
          attachCallLocalVideo();
          attachCallRemoteVideo();
        }

        function updateMinimizedCallBanner(){
          const banner = document.getElementById('call-minimized-banner');
          if (!banner || banner.classList.contains('hidden')) return;
          const msgBtn = document.getElementById('call-minimized-msg-btn');
          const labelEl = document.getElementById('call-minimized-label');
          if (typeof lectureBannerActive === 'function' && lectureBannerActive() && !callMinimized) {
            const cls = lectureClassById(liveLectureState.classId);
            const nm = document.getElementById('call-minimized-name');
            if (nm) nm.textContent = (cls && cls.name) || 'Live session';
            const tm = document.getElementById('call-minimized-timer');
            if (tm) tm.textContent = formatCallTime(liveLectureState.seconds);
            if (labelEl) labelEl.textContent = 'Session in progress';
            if (msgBtn) msgBtn.style.display = 'none';
            const mb = document.getElementById('call-minimized-mute-btn');
            if (mb) mb.innerHTML = Icon(liveLectureState.muted ? 'micOff' : 'mic', 'w-4 h-4');
            return;
          }
          if (labelEl) labelEl.textContent = 'Call in progress';
          if (labelEl && isMeetingConvo(callState.convoId)) labelEl.textContent = 'Meeting in progress';
          if (msgBtn) msgBtn.style.display = isMeetingConvo(callState.convoId) ? 'none' : '';
          const timer = document.getElementById('call-minimized-timer');
          if (timer) timer.textContent = callState.statusOverride || (callState.connected ? formatCallTime(callState.seconds) : '…');
          const nameEl = document.getElementById('call-minimized-name');
          if (nameEl) {
            const meta = convoMeta[callState.convoId] || {};
            nameEl.textContent = callDisplayName(meta) || 'Call';
          }
          const muteBtn = document.getElementById('call-minimized-mute-btn');
          if (muteBtn) muteBtn.innerHTML = Icon(callState.muted ? 'micOff' : 'mic', 'w-4 h-4');
        }

        // Mute toggle from the minimized banner
        function callBannerToggleMute(){
          if (lectureBannerActive() && !callMinimized) { lectureBannerToggleMute(); return; }
          toggleCallControl('muted');
          updateMinimizedCallBanner();
        }

        // Message icon on the minimized banner: opens the chat with whoever the call is with,
        // while leaving the call minimized and running
        function callBannerMessage(){
          if (!callState.convoId || isMeetingConvo(callState.convoId)) return;
          openConversation(callState.convoId);
        }

        // The plus on the minimized banner goes back to the full call screen first,
        // then shows the add-to-call list.
        function callBannerEnd(){
          if (lectureBannerActive() && !callMinimized) { endLecture(); return; }
          endCall();
        }
        function callBannerAddToCall(){
          if (lectureBannerActive() && !callMinimized) { openLectureAddPeople(); return; }
          if (!callState.convoId) return;
          callMinimized = false;
          const banner = document.getElementById('call-minimized-banner');
          if (banner) banner.classList.add('hidden');
          openAddToCall();
        }

        // ---- Call notes: a short note per conversation, jotted down while a call with them is in
        // progress (via the pencil icon on the minimized banner) and kept even after the call ends
        // --
        let callNotes = {};
        let activeCallNotesConvoId = null;
        let callNotesSaveTimer = null;

        function openCallNotes(){
          if (lectureBannerActive() && !callMinimized) {
            activeCallNotesConvoId = 'lecture:' + liveLectureState.lectureId;
            const cls = lectureClassById(liveLectureState.classId);
            const modal = document.getElementById('callNotesModal');
            const titleEl = document.getElementById('callNotesModalTitle');
            const ta = document.getElementById('callNotesTextarea');
            const hint = document.getElementById('callNotesSavedHint');
            if (titleEl) titleEl.textContent = `Notes · ${(cls && cls.name) || 'Live session'}`;
            if (ta) ta.value = lectureNoteText();
            if (hint) hint.textContent = 'Saved to your Notebook';
            if (modal) modal.classList.remove('hidden');
            callNotesWatch();
            requestAnimationFrame(() => { if (ta) ta.focus(); });
            return;
          }
          if (!callState.convoId) return;
          activeCallNotesConvoId = callState.convoId;
          const modal = document.getElementById('callNotesModal');
          const titleEl = document.getElementById('callNotesModalTitle');
          const ta = document.getElementById('callNotesTextarea');
          const hint = document.getElementById('callNotesSavedHint');
          if (titleEl) {
            const meta = convoMeta[callState.convoId] || {};
            titleEl.textContent = `Notes · ${callDisplayName(meta) || 'Call'}`;
          }
          if (ta) ta.value = callNotes[activeCallNotesConvoId] || '';
          if (hint) hint.textContent = 'Saved automatically';
          if (modal) modal.classList.remove('hidden');
          callNotesWatch();
          requestAnimationFrame(() => { if (ta) ta.focus(); });
        }

        // The keyboard overlays the page, so lift the notes panel above it: the panel stays tall and
        // the text box inside it stays fully visible while typing
        function callNotesPlace(){
          const modal = document.getElementById('callNotesModal');
          if (!modal || modal.classList.contains('hidden')) return;
          // Lift the panel by the real keyboard height only while the keyboard is actually showing;
          // the moment it closes the space goes back to nothing, even if the text box still has focus
          const vv = window.visualViewport;
          let inset = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
          if (inset < 50) inset = 0;
          modal.style.paddingBottom = inset + 'px';
          const panel = document.getElementById('callNotesPanel');
          if (panel) panel.style.paddingBottom = inset > 0 ? '16px' : 'calc(env(safe-area-inset-bottom, 16px) + 16px)';
        }
        function callNotesWatch(){
          const ta = document.getElementById('callNotesTextarea');
          if (ta && !ta.dataset.cnw) {
            ta.dataset.cnw = '1';
            ta.addEventListener('focus', () => { setTimeout(callNotesPlace, 60); setTimeout(callNotesPlace, 300); });
            ta.addEventListener('blur', () => { setTimeout(callNotesPlace, 60); setTimeout(callNotesPlace, 350); });
          }
          if (window.visualViewport && !window.__cnVV) {
            window.__cnVV = true;
            window.visualViewport.addEventListener('resize', callNotesPlace);
            window.visualViewport.addEventListener('scroll', callNotesPlace);
            window.addEventListener('resize', callNotesPlace);
          }
          callNotesPlace();
        }

        function closeCallNotesModal(){
          const modal = document.getElementById('callNotesModal');
          if (modal) { modal.classList.add('hidden'); modal.style.paddingBottom = ''; }
          activeCallNotesConvoId = null;
        }

        function handleCallNotesInput(){
          const key = activeCallNotesConvoId;
          const ta = document.getElementById('callNotesTextarea');
          if (!key || !ta) return;
          if (String(key).indexOf('lecture:') === 0) {
            saveLectureNoteText(ta.value);
            const h = document.getElementById('callNotesSavedHint');
            if (h) h.textContent = 'Saving…';
            if (callNotesSaveTimer) clearTimeout(callNotesSaveTimer);
            callNotesSaveTimer = setTimeout(() => {
              queueSaveUserState();
              const h2 = document.getElementById('callNotesSavedHint');
              if (h2) h2.textContent = 'Saved to your Notebook';
            }, 500);
            return;
          }
          callNotes[key] = ta.value;
          const hint = document.getElementById('callNotesSavedHint');
          if (hint) hint.textContent = 'Saving…';
          if (callNotesSaveTimer) clearTimeout(callNotesSaveTimer);
          callNotesSaveTimer = setTimeout(() => {
            queueSaveUserState();
            const hintNow = document.getElementById('callNotesSavedHint');
            if (hintNow) hintNow.textContent = 'Saved automatically';
          }, 500);
        }

        function ensurePeerConnection(peerId){
          let entry = callPeers[peerId];
          if (entry && entry.pc) return entry.pc;
          if (!entry) entry = callPeers[peerId] = { pc: null, stream: null, role: null, pendingIce: [], remoteDescSet: false, userId: null, connected: false };
          const pc = new RTCPeerConnection(RTC_ICE_SERVERS);
          entry.pc = pc;
          if (callLocalStream) {
            callLocalStream.getTracks().forEach(t => pc.addTrack(t, callLocalStream));
            // Ask for a sharper picture: higher bitrate ceiling, keep resolution over frame rate when the line is weak
            try {
              pc.getSenders().forEach(snd => {
                if (!snd.track || snd.track.kind !== 'video' || !snd.getParameters) return;
                const prm = snd.getParameters();
                if (!prm.encodings || !prm.encodings.length) prm.encodings = [{}];
                prm.encodings[0].maxBitrate = 1500000;
                prm.degradationPreference = 'maintain-resolution';
                snd.setParameters(prm).catch(() => {});
                snd.track.contentHint = 'motion';
              });
            } catch (e) {}
          }
          pc.onicecandidate = (e) => {
            if (e.candidate) sendCallSignal({ kind: 'ice', candidate: e.candidate, to: peerId });
          };
          pc.ontrack = (e) => {
            entry.stream = e.streams[0] || entry.stream || new MediaStream([e.track]);
            entry.connected = true;
            if (!callState.connected) {
              callState.connected = true;
              callState.pendingRingTargets = null;
              clearCallTimers();
              startCallClock();
            }
            const screen = document.getElementById('call-screen');
            if (screen) screen.outerHTML = callHTML();
            attachCallLocalVideo();
            attachCallRemoteVideo();
          };
          return pc;
        }

        function sendCallSignal(payload){
          if (!callChannel) return;
          callChannel.send({ type: 'broadcast', event: 'signal', payload: Object.assign({ from: myCallPeerId }, payload) });
        }

        async function joinCallSignaling(convoId, sb){
          myCallPeerId = newCallPeerId();
          const myId = await getCurrentUserId();
          myCallUserId = myId;
          callChannel = sb.channel(`call:${convoId}`, { config: { private: true, broadcast: { self: false } } });
          callChannel.on('broadcast', { event: 'signal' }, ({ payload }) => handleCallSignal(payload));
          callChannel.subscribe((status) => {
            if (status === 'SUBSCRIBED') sendCallSignal({ kind: 'join', userId: myId, muted: !!callState.muted, camOff: !!callState.camOff });
          });
        }

        async function maybeBecomeCallOfferer(peerId){
          const entry = callPeers[peerId];
          if (!entry || entry.role) return;
          entry.role = myCallPeerId > peerId ? 'offerer' : 'answerer';
          if (entry.role === 'offerer') {
            const pc = ensurePeerConnection(peerId);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendCallSignal({ kind: 'offer', sdp: offer, to: peerId });
          }
        }

        async function handleCallSignal(payload){
          if (!payload || payload.from === myCallPeerId) return;
          if (payload.to && payload.to !== myCallPeerId) return;
          if (payload.kind === 'meeting_end') { meetingHandleEndSignal(); return; }
          if (payload.kind === 'meeting_reaction' || payload.kind === 'meeting_comment') { meetingReceiveExtra(payload); return; }
          if (payload.kind === 'call_mode') { onRemoteCallMode(!!payload.video); return; }
          if (typeof payload.kind === 'string' && payload.kind.indexOf('ct_') === 0) { try { if (window.CT) CT.onSignal(payload, callPeers[payload.from]); } catch (e) { console.warn('call tools signal', e); } return; }
          if (payload.kind === 'state') {
            const stateEntry = callPeers[payload.from];
            if (stateEntry) {
              stateEntry.muted = !!payload.muted;
              stateEntry.camOff = !!payload.camOff;
              const wasHand = !!stateEntry.hand;
              stateEntry.hand = !!payload.hand;
              if (stateEntry.hand && !wasHand && stateEntry.userId) callToast(callMemberName(stateEntry.userId));
              refreshCallStage();
            }
            return;
          }
          if (payload.kind === 'unmute_all') {
            const sender = callPeers[payload.from];
            const senderId = sender && sender.userId;
            if (!senderId || senderId !== payload.userId || callAdminUserIds().indexOf(senderId) === -1) return;
            if (callState.muted) {
              callState.muted = false;
              applyCallTrackStates();
              broadcastMyCallState();
              refreshCallControls();
              if (isGroupCallConvo(callState.convoId)) refreshCallStage();
              callToast(callMemberName(senderId) + ' unmuted everyone');
            }
            return;
          }
          if (payload.kind === 'mute_all') {
            // Only honoured when it comes from someone who really is an admin of this call
            const sender = callPeers[payload.from];
            const senderId = sender && sender.userId;
            if (!senderId || senderId !== payload.userId || callAdminUserIds().indexOf(senderId) === -1) return;
            if (!callState.muted) {
              callState.muted = true;
              applyCallTrackStates();
              broadcastMyCallState();
              refreshCallControls();
              if (isGroupCallConvo(callState.convoId)) refreshCallStage();
              callToast(callMemberName(senderId) + ' muted everyone');
            }
            return;
          }
          if (payload.kind === 'join' || payload.kind === 'here') {
            const entry = callPeers[payload.from] || (callPeers[payload.from] = { pc: null, stream: null, role: null, pendingIce: [], remoteDescSet: false, userId: null, connected: false, muted: false, camOff: false });
            entry.userId = payload.userId || entry.userId;
            if (payload.muted !== undefined) entry.muted = !!payload.muted;
            if (payload.camOff !== undefined) entry.camOff = !!payload.camOff;
            if (payload.hand !== undefined) entry.hand = !!payload.hand;
            if (entry.userId && isMeetingConvo(callState.convoId)) meetingResolvePeer(entry.userId);
            if (payload.kind === 'join') {
              try { if (window.CT) setTimeout(() => CT.onPeerJoin(payload.from), 1500); } catch (e) {}
              const myId = await getCurrentUserId();
              sendCallSignal({ kind: 'here', userId: myId, to: payload.from, muted: !!callState.muted, camOff: !!callState.camOff, hand: !!callState.handRaised });
            }
            // Switched between voice and video while it was still ringing: tell whoever just picked up
            if (callState.modeSwitched && !callState.connected && !isGroupCallConvo(callState.convoId) && !isMeetingConvo(callState.convoId)) sendCallSignal({ kind: 'call_mode', video: callState.type === 'video', to: payload.from });
            await maybeBecomeCallOfferer(payload.from);
            return;
          }
          if (payload.kind === 'hangup') {
            handlePeerHangup(payload.from);
            return;
          }
          const pc = ensurePeerConnection(payload.from);
          const entry = callPeers[payload.from];
          if (payload.kind === 'offer') {
            entry.role = 'answerer';
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            entry.remoteDescSet = true;
            await flushPendingIceCandidates(entry);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendCallSignal({ kind: 'answer', sdp: answer, to: payload.from });
          } else if (payload.kind === 'answer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            entry.remoteDescSet = true;
            await flushPendingIceCandidates(entry);
          } else if (payload.kind === 'ice') {
            if (entry.remoteDescSet) {
              try { await pc.addIceCandidate(payload.candidate); } catch (e) {  }
            } else {
              entry.pendingIce.push(payload.candidate);
            }
          }
        }

        async function flushPendingIceCandidates(entry){
          for (const c of entry.pendingIce) {
            try { await entry.pc.addIceCandidate(c); } catch (e) {  }
          }
          entry.pendingIce = [];
        }

        function handlePeerHangup(peerId){
          try { if (window.CT) CT.onPeerLeft(peerId); } catch (e) {}
          const entry = callPeers[peerId];
          if (entry) {
            if (entry.pc) { entry.pc.onicecandidate = null; entry.pc.ontrack = null; entry.pc.close(); }
            delete callPeers[peerId];
          }
          if (Object.keys(callPeers).length === 0 && !isMeetingConvo(callState.convoId)) {
            endCall(true);
          } else {
            const screen = document.getElementById('call-screen');
            if (screen) screen.outerHTML = callHTML();
            attachCallLocalVideo();
            attachCallRemoteVideo();
          }
        }

        function teardownCallSignaling(){
          if (callChannel) {
            sendCallSignal({ kind: 'hangup' });
            const sb = getSupabaseClient();
            // Give the hang-up a moment to leave before the channel closes
            const dying = callChannel;
            if (sb) setTimeout(() => { try { sb.removeChannel(dying); } catch (e) {  } }, 1200);
            callChannel = null;
          }
          Object.values(callPeers).forEach(entry => {
            if (entry.pc) { entry.pc.onicecandidate = null; entry.pc.ontrack = null; entry.pc.close(); }
          });
          callPeers = {};
          myCallPeerId = null;
          myCallUserId = null;
        }

        // Drag the small picture anywhere inside the call screen (works for whichever picture is currently small)
        let callPipDragging = false;
        (function installCallPipDrag(){
          if (window.__callPipDragInstalled) return;
          window.__callPipDragInstalled = true;
          let drag = null;
          document.addEventListener('pointerdown', function(e){
            const el = e.target.closest && e.target.closest('.cu-tile > .cu-pip, .cu-tile.cu-swap > #call-remote-video');
            if (!el || e.target.closest('.cu-flip')) return;
            const tile = el.parentElement;
            if (tile.classList.contains('cu-swap') && el.classList.contains('cu-pip')) return; // that one is the big picture now
            const tr = tile.getBoundingClientRect(), er = el.getBoundingClientRect();
            drag = { el, tile, tr, w: er.width, h: er.height, dx: e.clientX - er.left, dy: e.clientY - er.top, sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId };
          }, true);
          document.addEventListener('pointermove', function(e){
            if (!drag || e.pointerId !== drag.id) return;
            if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return;
            if (!drag.moved) { drag.moved = true; callPipDragging = true; try { drag.el.setPointerCapture(e.pointerId); } catch (_) {} }
            const tr = drag.tr;
            let x = e.clientX - drag.dx - tr.left, y = e.clientY - drag.dy - tr.top;
            x = Math.max(6, Math.min(tr.width - drag.w - 6, x));
            y = Math.max(6, Math.min(tr.height - drag.h - 6, y));
            const px = +(x / tr.width * 100).toFixed(2), py = +(y / tr.height * 100).toFixed(2);
            callState.pipPos = { x: px, y: py };
            drag.tile.classList.add('cu-moved');
            drag.tile.style.setProperty('--pip-x', px + '%');
            drag.tile.style.setProperty('--pip-y', py + '%');
            e.preventDefault();
          }, true);
          function end(e){
            if (!drag || (e && e.pointerId !== drag.id)) return;
            const d = drag; const was = d.moved; drag = null;
            if (was) {
              // Let go anywhere: the picture glides to the nearest edge of the screen (never stays in the middle)
              const tr = d.tr, m = 10, p = callState.pipPos || { x: 0, y: 0 };
              let x = p.x / 100 * tr.width, y = p.y / 100 * tr.height;
              const dist = { l: x, r: tr.width - d.w - x, t: y, b: tr.height - d.h - y };
              const side = Object.keys(dist).reduce(function(a, k){ return dist[k] < dist[a] ? k : a; }, 'l');
              if (side === 'l') x = m; else if (side === 'r') x = tr.width - d.w - m;
              else if (side === 't') y = m; else y = tr.height - d.h - m;
              x = Math.max(m, Math.min(tr.width - d.w - m, x)); y = Math.max(m, Math.min(tr.height - d.h - m, y));
              callState.pipPos = { x: +(x / tr.width * 100).toFixed(2), y: +(y / tr.height * 100).toFixed(2) };
              d.tile.classList.add('cu-snapping');
              d.tile.style.setProperty('--pip-x', callState.pipPos.x + '%');
              d.tile.style.setProperty('--pip-y', callState.pipPos.y + '%');
              setTimeout(function(){ d.tile.classList.remove('cu-snapping'); }, 260);
              setTimeout(function(){ callPipDragging = false; }, 80);
            }
          }
          document.addEventListener('pointerup', end, true);
          document.addEventListener('pointercancel', end, true);
        })();

        // Tap the small picture to make it the big one (and the big one becomes the small one).
        // Only CSS classes change: the <video> elements are never moved or rebuilt, so nothing blinks.
        function toggleCallVideoSwap(fromSmallLocal){
          if (callPipDragging) return;                                 // a drag just ended: not a tap
          if (fromSmallLocal === true && callState.swapped) return;   // big local picture: ignore taps
          if (fromSmallLocal === false && !callState.swapped) return; // big remote picture: ignore taps
          callState.swapped = !callState.swapped;
          const tile = document.querySelector('#call-stage-wrap .cu-tile');
          if (tile) tile.classList.toggle('cu-swap', !!callState.swapped);
        }
        function attachCallLocalVideo(){
          const v = document.getElementById('call-local-video');
          if (v && callLocalStream) { v.srcObject = callLocalStream; v.style.transform = callState.facing === 'environment' ? 'none' : 'scaleX(-1)'; }
          try { if (window.CT) CT.mount(); } catch (e) {}
        }
        function attachCallRemoteVideo(){
          const peerIds = Object.keys(callPeers);
          if (!isGroupCallConvo() && peerIds.length) {
            const stream = callPeers[peerIds[0]].stream;
            const v = document.getElementById('call-remote-video');
            if (v && stream) v.srcObject = stream;
            const a = document.getElementById('call-remote-audio');
            if (a && stream) a.srcObject = stream;
          } else {
            peerIds.forEach(pid => {
              const stream = callPeers[pid].stream;
              if (!stream) return;
              const v = document.getElementById('call-remote-video-' + pid);
              if (v) v.srcObject = stream;
              const a = document.getElementById('call-remote-audio-' + pid);
              if (a) a.srcObject = stream;
            });
          }
          if (callMinimized || (callState.convoId && currentOverlayKind !== 'call')) {
            const bgAudio = document.getElementById('call-bg-audio');
            if (bgAudio) {
              const anyStream = Object.values(callPeers).find(e => e.stream);
              bgAudio.srcObject = anyStream ? anyStream.stream : null;
            }
          }
        }

        function applyCallTrackStates(){
          if (!callLocalStream) return;
          callLocalStream.getAudioTracks().forEach(t => t.enabled = !callState.muted);
          callLocalStream.getVideoTracks().forEach(t => t.enabled = !callState.camOff);
        }

        function stopCallLocalStream(){
          if (callLocalStream) {
            callLocalStream.getTracks().forEach(t => t.stop());
            callLocalStream = null;
          }
        }

        function clearCallTimers(){
          if (callRingTimeout) { clearTimeout(callRingTimeout); callRingTimeout = null; }
          if (callAnswerTimeout) { clearTimeout(callAnswerTimeout); callAnswerTimeout = null; }
          if (callTickInterval) { clearInterval(callTickInterval); callTickInterval = null; }
        }

        function formatCallTime(total){
          total = Math.max(0, Math.floor(Number(total) || 0)); // whole seconds only, no milliseconds in the label
          const m = Math.floor(total / 60).toString().padStart(2,'0');
          const s = (total % 60).toString().padStart(2,'0');
          return `${m}:${s}`;
        }

        function endCall(remoteInitiated){
          const wasConnected = callState.connected;
          const wasMinimized = callMinimized;
          const callDurationSecs = callState.seconds;
          const callType = callState.type;
          const endedCallDir = callState.callDir || 'out';
          const hungUpBeforeAnswer = !wasConnected && !remoteInitiated && endedCallDir === 'out' && !callState.statusOverride && !!callState.pendingRingTargets && callState.pendingRingTargets.size > 0 && !isMeetingConvo(callState.convoId);
          const hungUpConvo = callState.convoId;
          try { if (window.CT) CT.end(hungUpConvo); } catch (e) { console.warn('call tools end', e); }
          closeCallNotesModal();
          clearCallTimers();
          stopCallLocalStream();
          if (!remoteInitiated) {
            if (wasConnected && !isMeetingConvo(callState.convoId)) {
              const endPeerIds = Object.values(callPeers).map(en => en && en.userId).filter(Boolean);
              const metaOther = convoMeta[hungUpConvo] && convoMeta[hungUpConvo].otherUserId;
              if (!endPeerIds.length && metaOther) endPeerIds.push(metaOther);
              getCurrentUserId().then(myId => {
                endPeerIds.forEach(uid => broadcastToUserChannel(uid, 'ended', { convoId: hungUpConvo, fromUserId: myId }));
              }).catch(() => {});
            }
            if (callState.pendingRingTargets) {
              Array.from(callState.pendingRingTargets).forEach(uid => sendCallCancel(callState.convoId, uid));
            }
            teardownCallSignaling();
          } else {
            Object.values(callPeers).forEach(entry => {
              if (entry.pc) { entry.pc.onicecandidate = null; entry.pc.ontrack = null; entry.pc.close(); }
            });
            callPeers = {};
            if (callChannel) { const sb = getSupabaseClient(); if (sb) sb.removeChannel(callChannel); callChannel = null; }
            myCallPeerId = null;
          }
          callMinimized = false;
          const banner = document.getElementById('call-minimized-banner');
          if (banner) banner.classList.add('hidden');
          resetCallBannerPos();
          const bgAudio = document.getElementById('call-bg-audio');
          if (bgAudio) bgAudio.srcObject = null;
          const endedId = callState.convoId;
          const endedWasMeeting = isMeetingConvo(endedId);
          if (wasConnected && endedId && !endedWasMeeting) {
            logCallEvent(endedId, `${callType === 'video' ? 'Video' : 'Voice'} call, ${formatCallTime(callDurationSecs)}`, endedCallDir);
          }
          if (hungUpBeforeAnswer && hungUpConvo) logCallEvent(hungUpConvo, `${callType === 'video' ? 'Video' : 'Voice'} call, cancelled`, 'out');
          if (endedWasMeeting) meetingOnCallEnded();
          callState = { convoId: null, type: 'audio', connected: false, seconds: 0, muted: false, speaker: false, camOff: false, mediaError: null, statusOverride: null, pendingRingTargets: null };
          groupCallFullscreenId = null;
          callSheetOpen = false;
          if (typeof restoreRightPanelAfterCall === 'function') restoreRightPanelAfterCall();
          if (wasMinimized) return;
          if (endedId && !endedWasMeeting) openConversation(endedId); else closeOverlay();
        }

        // ---- Call controls (mute/video/minimize/end) ----
        async function toggleCallControl(key){
          if (key === 'camOff' && callState.camOff && callState.type === 'video' && !(callLocalStream && callLocalStream.getVideoTracks().length)) {
            const t = await addCallCameraTrack();
            if (!t) return;
            callState.camOff = false;
            applyCallTrackStates(); broadcastMyCallState(); redrawCallScreen();
            return;
          }
          callState[key] = !callState[key];
          applyCallTrackStates();
          if (key === 'muted' || key === 'camOff') broadcastMyCallState();
          // Group tiles show a muted badge on your own tile, so they re-render on mute too
          if (key === 'camOff' || key === 'muted') refreshCallStage();
          refreshCallControls();
        }

        // Hands a live call's sound to the hidden background <audio> while the call screen is replaced by
        // another page, and takes it back when the call screen returns
        function keepCallAudioAlive(kind){
          try {
            if (!callState || !callState.convoId || callMinimized) return;
            const bg = document.getElementById('call-bg-audio');
            if (!bg) return;
            if (kind === 'call') { bg.srcObject = null; return; }
            const first = Object.values(callPeers).find(e => e.stream);
            bg.srcObject = first ? first.stream : null;
            if (first) { const pr = bg.play(); if (pr && pr.catch) pr.catch(() => {}); }
          } catch (e) {}
        }

        function openAddToCall(){
          openOverlay('addToCall');
        }

        function addToCallHTML(){
          const meta = convoMeta[callState.convoId] || {};
          const alreadyOnCall = new Set([
            ...((meta.members || []).map(m => m.otherUserId).filter(Boolean)),
            ...Object.values(callPeers).map(e => e.userId).filter(Boolean),
          ]);
          const contacts = newCollabContactSource().filter(c => c.otherUserId && !alreadyOnCall.has(c.otherUserId));
          return `
            <div class="px-5 pb-3 flex-shrink-0 border-b border-gray-100" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center gap-4">
                <button onclick="returnToCallScreen()" class="flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-lg font-display truncate grad-text">Add to call</div>
                </div>
              </div>
            </div>
            <div class="hdr-sub px-5 pt-3 text-xs text-gray-400">Tap someone to ring them in</div>
            <div class="flex-1 overflow-y-auto px-5" style="position:relative;">
              <div class="divide-y divide-gray-100 pb-24">
                ${contacts.length ? contacts.map(c => `
                  <button onclick="ringIntoCall('${c.otherUserId}')" class="w-full flex items-center gap-3 py-3 text-left">
                    <div class="w-11 h-11 rounded-full ${c.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(c,'w-5 h-5')}</div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[15px] text-gray-900 truncate">${escapeHtml(c.name)}</div>
                    </div>
                    ${Icon('phone','w-4 h-4 text-gray-300 flex-shrink-0')}
                  </button>`).join('') : `<div class="text-center text-gray-400 text-sm py-8">Everyone in your contacts is already on this call.</div>`}
              </div>
            </div>`;
        }

        function ringIntoCall(otherUserId){
          if (!callState.convoId || !otherUserId) { returnToCallScreen(); return; }
          if (!callState.connected) {
            if (!callState.pendingRingTargets) callState.pendingRingTargets = new Set();
            callState.pendingRingTargets.add(otherUserId);
          }
          sendCallRing(callState.convoId, callState.type, otherUserId);
          returnToCallScreen();
        }


        // Line icons (same style as the thumbs-up) for in-call reactions and raise hand, in space calls and live lectures.
        // The icon key is still what is sent over the wire. Colour follows the surrounding text.
        const CU_ICON_PATHS = {
          "clap": "<rect x=\"-1.7\" y=\"-6.8\" width=\"3.4\" height=\"13.6\" rx=\"1.7\" transform=\"translate(8.2 14.2) rotate(19)\"/><rect x=\"-1.7\" y=\"-6.8\" width=\"3.4\" height=\"13.6\" rx=\"1.7\" transform=\"translate(15.8 14.2) rotate(-19)\"/><path d=\"M12 1.5v2M6.3 3.2l1.3 1.5M17.7 3.2l-1.3 1.5\"/>",
          "thumbsUp": "<path d=\"M3.7 21.1a1.8 1.8 0 0 1-1.7-1.7V12.6a2.25 2.25 0 0 1 2.25-2.25a2.25 2.25 0 0 1 2.25 2.25V19.4a2.2 2.2 0 0 0 2.2 2.2H18.4a2.8 2.8 0 0 0 2.8-2.3L21.7 12.1a2.6 2.6 0 0 0-2.4-2.7H14.8V5.6c0-1.7-1.1-2.8-2.7-2.8h-1v4.2c0 1.4-.8 2.3-1.9 2.9\"/>",
          "heart": "<path d=\"M12 20.4S3 15.2 3 9.2A4.6 4.6 0 0 1 12 7.5 4.6 4.6 0 0 1 21 9.2c0 6-9 11.2-9 11.2z\"/>",
          "laugh": "<circle cx=\"12\" cy=\"12\" r=\"9.3\"/><path d=\"M17.6 12.8a5.6 5.6 0 0 1-11.2 0z\"/><path d=\"M8.8 8.9h.01M15.2 8.9h.01\"/>",
          "wow": "<circle cx=\"12\" cy=\"12\" r=\"9.3\"/><ellipse cx=\"12\" cy=\"15.6\" rx=\"2\" ry=\"2.7\"/><path d=\"M8.8 8.9h.01M15.2 8.9h.01\"/>",
          "party": "<path d=\"M5.4 11.2 2.2 21.6l10.4-3.7\"/><path d=\"M10.6 12.6c1.9 1.9 2.8 4.1 2 4.9-.8.8-3-.1-4.9-2-1.9-1.9-2.8-4.1-2-4.9.8-.8 3 .1 4.9 2z\"/><path d=\"M13.6 9.6l.4-.9c.2-.8.9-1.4 1.8-1.4h.4c.9 0 1.5-.7 1.4-1.6-.1-1.2.7-2.4 1.9-2.8L21.8 2.4\"/><path d=\"M13 13l.8-.3c.9-.3 1.8.2 2 1.1.1.7.7 1.2 1.4 1.2H18M10 6.4V5.7c0-.7.5-1.3 1.2-1.5.9-.2 1.4-1.1 1.1-2\"/><path d=\"M4 3h.01M21.6 8h.01M15 2h.01M21.6 20h.01\"/>",
          "handRaised": "<path d=\"M4.5 15V10a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0V6.5a1.5 1.5 0 0 1 3 0v5l1.6-1.9a1.5 1.5 0 0 1 2.3 1.9L18.5 16c-1 2.6-2.6 5-6 5s-5.2-1.4-6.4-3.3z\"/><path d=\"M7.5 10v2M10.5 6v5M13.5 6.5v4.5\"/>",
          "reactions": "<circle cx=\"12\" cy=\"12\" r=\"9.3\"/><path d=\"M8 14.2s1.5 2.3 4 2.3 4-2.3 4-2.3\"/><path d=\"M8.8 9h.01M15.2 9h.01\"/>"
};
        function cuIconSvg(icon, cls){
          if (icon === 'handRaised') return handRaisedImg(cls);
          const p = CU_ICON_PATHS[icon];
          if (!p) return '';
          return '<svg viewBox="0 0 24 24" class="' + (cls || '') + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
        }
        // Real emojis for in-call reactions and the thumbs-up (the icon key is still what is sent over the wire)
        const CU_EMOJI = { clap: '\u{1F44F}', thumbsUp: '\u{1F44D}', heart: '\u2764\uFE0F', laugh: '\u{1F602}', wow: '\u{1F62E}', party: '\u{1F389}', handRaised: '\u270B', reactions: '\u{1F60A}' };
        function cuEmoji(icon){ return CU_EMOJI[icon] || ''; }

        // Message box that rides on top of the on-screen keyboard. It is mounted on <body> so no
        // transformed/clipped parent can push it under the keyboard.
        let cuCommentTimer = null;
        function cuKeyboardInset(){
          const bar = document.getElementById('cu-comment-bar');
          const ae = document.activeElement;
          const focused = !!(bar && ae && bar.contains(ae));
          if (typeof getKeyboardInset === 'function') return getKeyboardInset(focused);
          const vv = window.visualViewport;
          return vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
        }
        function cuPlaceCommentBar(){
          const bar = document.getElementById('cu-comment-bar');
          if (!bar) return;
          const inset = cuKeyboardInset();
          bar.style.bottom = inset + 'px';
          bar.style.transition = 'bottom .12s ease-out';
          bar.style.paddingBottom = inset > 0 ? '10px' : 'calc(env(safe-area-inset-bottom,0px) + 12px)';
        }
        function cuMountCommentBar(o){
          if (document.getElementById('cu-comment-wrap')) return;
          const w = document.createElement('div');
          w.id = 'cu-comment-wrap';
          w.innerHTML = `
            <div class="cu-backdrop" style="z-index:99980;" onclick="${o.onClose}"></div>
            <div id="cu-comment-bar" class="cu-bsheet" style="z-index:99981;">
              <div class="cu-bsheet-grab"></div>
              <div style="display:flex;align-items:center;gap:10px;padding:2px 6px 0;">
                <input id="${o.inputId}" type="text" placeholder="${o.placeholder}" maxlength="200" enterkeyhint="send" autocomplete="off"
                  style="flex:1;min-width:0;height:46px;border-radius:999px;padding:0 18px;font-size:16px;outline:none;border:0;background:var(--cu-soft);color:var(--cu-fg);"
                  onkeydown="if(event.key==='Enter'){event.preventDefault();${o.onSend};}">
                <button onclick="${o.onSend}" title="Send" style="width:46px;height:46px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;background:rgba(30,144,255,.72);">${Icon('send','w-5 h-5')}</button>
              </div>
            </div>`;
          document.body.appendChild(w);
          cuPlaceCommentBar();
          if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', cuPlaceCommentBar);
            window.visualViewport.addEventListener('scroll', cuPlaceCommentBar);
          }
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', cuPlaceCommentBar);
          const inp = document.getElementById(o.inputId);
          if (inp) { inp.addEventListener('focus', cuPlaceCommentBar); inp.addEventListener('blur', () => setTimeout(cuPlaceCommentBar, 50)); }
          cuCommentTimer = setInterval(cuPlaceCommentBar, 100);
          setTimeout(() => { const i = document.getElementById(o.inputId); if (i) i.focus(); cuPlaceCommentBar(); }, 60);
        }
        function cuUnmountCommentBar(){
          const w = document.getElementById('cu-comment-wrap');
          if (w) w.remove();
          if (cuCommentTimer) { clearInterval(cuCommentTimer); cuCommentTimer = null; }
          if (window.visualViewport) {
            window.visualViewport.removeEventListener('resize', cuPlaceCommentBar);
            window.visualViewport.removeEventListener('scroll', cuPlaceCommentBar);
          }
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.removeEventListener('geometrychange', cuPlaceCommentBar);
        }

        // ---- Call screen markup (1:1, group and meeting) ----------------------------------
        // Shared look for every call screen (class lectures use it too): dark blue stage,
        // glass top bar, rounded tiles with name chips, and a floating control bar.
        function ensureCallUiStyles(){
          if (document.getElementById('call-ui-styles')) return;
          const st = document.createElement('style');
          st.id = 'call-ui-styles';
          st.textContent = `

            body{--cu-bg:#f8fafc;--cu-fg:#0f172a;--cu-sub:#64748b;--cu-soft:rgba(15,23,42,.07);--cu-soft2:rgba(15,23,42,.12);--cu-line:#e2e8f0;--cu-tile:#e5eaf2;--cu-sheet:#ffffff;--cu-bar:#ffffff;--cu-blue-soft:rgba(30,144,255,.1);--cu-endtxt:#dc2626;--cu-accepttxt:#16a34a;--cu-alerttxt:#92400e;}
            body.dark-mode{--cu-glow:rgba(30,144,255,.10);--cu-bg:#121212;--cu-fg:#ffffff;--cu-sub:#9a9a9a;--cu-soft:rgba(255,255,255,.09);--cu-soft2:rgba(255,255,255,.16);--cu-line:#2b2b2b;--cu-tile:#1e1e1e;--cu-sheet:#1e1e1e;--cu-bar:#1e1e1e;--cu-blue-soft:rgba(30,144,255,.16);--cu-endtxt:#fecaca;--cu-accepttxt:#bbf7d0;--cu-alerttxt:#fde68a;}
            ::view-transition-old(root),::view-transition-new(root){animation-duration:.18s;animation-timing-function:ease-out;}
            .cu-soft-btn{background:var(--cu-soft2);color:var(--cu-fg);}
            body.dark-mode .cu-float,body.dark-mode .cu-bsheet,body.dark-mode .cu-pip,body.dark-mode .cu-corner.cu-hand,body.dark-mode .cu-toast,body.dark-mode .cu-ctl.accept .cu-ctl-btn{box-shadow:none;}
            body.dark-mode .cu-float,body.dark-mode .cu-corner.cu-hand{border:1px solid var(--cu-line);}
            body.dark-mode .cu-bsheet{border-top:1px solid var(--cu-line);}
            body.dark-mode .cu-toast{background:var(--cu-sheet);border:1px solid var(--cu-line);color:var(--cu-fg);}
            .cu-float{background:var(--cu-sheet);color:var(--cu-fg);box-shadow:0 4px 14px rgba(0,0,0,.18);}
            .cu-float.lecture-reaction-float.rounded-full{border-radius:24px !important;}
            @supports (corner-shape:squircle){ .cu-float.lecture-reaction-float.rounded-full{corner-shape:squircle;border-radius:34px !important;} }
            .cu-float .cu-float-sub{color:var(--cu-fg);}
            .cu-backdrop{position:fixed;inset:0;z-index:30;background:rgba(0,0,0,.35);animation:cuFade .2s ease;}
            .cu-bsheet{position:fixed;left:0;right:0;bottom:0;z-index:40;max-width:560px;margin:0 auto;background:var(--cu-sheet);color:var(--cu-fg);border-radius:24px 24px 0 0;padding:8px 10px calc(env(safe-area-inset-bottom,0px) + 16px);box-shadow:0 -10px 40px rgba(0,0,0,.25);animation:cuSheetUp .26s cubic-bezier(.22,1,.36,1);}
            .cu-bsheet-grab{width:40px;height:4px;border-radius:2px;background:var(--cu-soft2);margin:6px auto 8px;}
            .cu-bsheet-row{width:100%;display:flex;align-items:center;gap:14px;padding:14px 14px;border-radius:14px;text-align:left;font-weight:600;font-size:15px;color:inherit;}
            .cu-bsheet-row:active{background:var(--cu-soft);}
            .cu-bsheet-row.red{color:#ef4444;}
            .cu-tile.cu-speaking,.cu-pip.cu-speaking{outline:3px solid #22c55e;outline-offset:-3px;}
            .cu-flip{position:absolute;right:8px;bottom:8px;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;z-index:3;cursor:pointer;}
            .cu-bsheet-row{border-radius:0;border-bottom:1px solid var(--cu-line);padding:12px 4px;}
            .cu-bsheet-row:last-child{border-bottom:0;}
            .cu-bsheet-row > :first-child{width:38px !important;height:38px;flex-shrink:0;border-radius:12px;background:var(--cu-blue-soft);color:#1e90ff;display:flex;align-items:center;justify-content:center;padding:9px;font-size:20px !important;}
            .cu-bsheet-row.red > :first-child{background:rgba(239,68,68,.12);color:#ef4444;}
            .cu-bsheet-row small{display:block;font-size:12px;font-weight:500;color:var(--cu-sub);margin-top:2px;}
            .cu-emoji-row{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:10px 6px 6px;}
            .cu-emoji-btn{color:var(--cu-fg);width:100%;max-width:62px;aspect-ratio:1;margin:0 auto;border-radius:50%;font-size:clamp(24px,7.4vw,31px);line-height:1;display:flex;align-items:center;justify-content:center;background:var(--cu-soft);transition:transform .12s ease;}
            .cu-emoji-btn:active{transform:scale(.88);}
            @keyframes cuSheetUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
            @keyframes cuFade{from{opacity:0}to{opacity:1}}
            .cu-screen{position:relative;display:flex;flex-direction:column;flex:1 1 0%;min-height:0;color:var(--cu-fg);overflow:hidden;background:var(--cu-bg);}
            .cu-top{display:flex;align-items:center;gap:10px;padding:6px 14px 4px;flex-shrink:0;position:relative;z-index:2;}
            .cu-glass{width:42px;height:42px;flex-shrink:0;border-radius:999px;display:flex;align-items:center;justify-content:center;color:var(--cu-fg);background:var(--cu-soft);border:1px solid var(--cu-line);transition:transform .12s ease,background .15s ease;position:relative;}
            .cu-glass:active{transform:scale(.93);background:var(--cu-soft2);}
            .cu-glass .cu-count{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#1e90ff;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;}
            .cu-title{flex:1;min-width:0;text-align:center;}
            .cu-top.cu-top2{flex-direction:column;align-items:stretch;gap:2px;}
            .cu-top2 .cu-top-row{display:flex;align-items:center;gap:10px;min-width:0;}
            .cu-top2 .cu-title-name{flex:1;min-width:0;text-align:left;}
            .cu-top2 .cu-status2{display:flex;justify-content:center;gap:10px;margin-top:2px;text-align:center;}
            .cu-title-name{font-family:'Gendy','Montserrat',sans-serif;font-weight:700;font-size:17px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
            .cu-status{display:inline-flex;align-items:center;gap:6px;margin-top:3px;font-size:12.5px;color:var(--cu-sub);font-variant-numeric:tabular-nums;}
            .cu-dot{width:7px;height:7px;border-radius:50%;background:#34d399;animation:cuPulse 1.8s infinite;}
            .cu-dot-warn{background:#fbbf24;animation-name:cuPulseWarn;}
            @keyframes cuPulse{0%{box-shadow:0 0 0 0 rgba(52,211,153,.55);}70%,100%{box-shadow:0 0 0 7px rgba(52,211,153,0);}}
            @keyframes cuPulseWarn{0%{box-shadow:0 0 0 0 rgba(251,191,36,.55);}70%,100%{box-shadow:0 0 0 7px rgba(251,191,36,0);}}
            .cu-alert{margin:6px 14px 0;padding:8px 12px;border-radius:14px;background:rgba(251,191,36,.16);color:var(--cu-alerttxt);font-size:12px;font-weight:600;flex-shrink:0;}
            .cu-grant{display:block;width:100%;margin:6px 0 0;padding:6px 14px;background:none;border:0;box-shadow:none;color:#1e90ff;font-size:13px;font-weight:600;text-align:center;flex-shrink:0;cursor:pointer;-webkit-tap-highlight-color:transparent;}
            .cu-grant:active{opacity:.6;}
            .cu-grant-text{color:var(--cu-sub);cursor:default;}
            .cu-adminbar{display:flex;justify-content:center;padding:6px 14px 0;flex-shrink:0;}
            .cu-pill{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;color:var(--cu-fg);font-size:13px;font-weight:700;background:var(--cu-soft);border:1px solid var(--cu-line);transition:transform .12s ease,background .15s ease;}
            .cu-pill:active{transform:scale(.96);background:var(--cu-soft2);}
            .cu-stage{flex:1 1 0%;min-height:0;position:relative;padding:8px 12px;display:flex;align-items:center;justify-content:center;}
            .cu-grid{width:100%;height:100%;display:grid;gap:10px;}
            .cu-tile{position:relative;overflow:hidden;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;text-align:left;border-radius:22px;background:var(--cu-tile);border:1px solid var(--cu-line);}
            .cu-tile video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:transparent;}
            .cu-tile video.hidden{display:none;}
            .cu-tile[data-span="2"]{grid-column:span 2;}
            .cu-tile video.object-contain{object-fit:contain;}
            .cu-bar-inner::-webkit-scrollbar{display:none;}
            .cu-avatar{color:#6b7280;width:clamp(52px,38%,96px);aspect-ratio:1;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 3px var(--cu-soft2);}
            .cu-avatar.cu-avatar-lg{width:clamp(96px,34vw,150px);}
            .cu-chip{position:absolute;left:8px;bottom:8px;max-width:calc(100% - 16px);padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-size:11.5px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
            .cu-corner{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5);color:#fff;}
            .cu-corner.cu-mute{background:rgba(239,68,68,.92);}
            .cu-corner.cu-hand{right:auto;left:8px;width:32px;height:32px;font-size:18px;line-height:1;color:var(--cu-fg);background:var(--cu-sheet);box-shadow:0 2px 8px rgba(0,0,0,.25);}
            .cu-ring{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(120,170,255,.38);animation:cuRing 2.6s ease-out infinite;}
            @keyframes cuRing{0%{transform:scale(.86);opacity:.9;}100%{transform:scale(1.65);opacity:0;}}
            .cu-voice{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;width:100%;}
            .cu-voice-avatar-wrap{position:relative;width:clamp(150px,46vw,200px);aspect-ratio:1;display:flex;align-items:center;justify-content:center;margin-bottom:12px;}
            .cu-voice-avatar{color:#6b7280;position:relative;width:100%;height:100%;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:none;}
            .cu-voice-name{font-size:22px;font-weight:700;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
            .cu-voice-sub{font-size:13px;color:var(--cu-sub);display:inline-flex;align-items:center;gap:6px;}
            .cu-pip{position:absolute;top:14px;right:14px;width:27%;max-width:130px;aspect-ratio:3/4;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.2);border:1px solid var(--cu-line);background:var(--cu-tile);display:flex;align-items:center;justify-content:center;}
            .cu-pip video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
            .cu-bar{flex-shrink:0;display:flex;justify-content:center;padding:8px 12px calc(env(safe-area-inset-bottom,0px) + 22px);position:relative;z-index:2;}
            .cu-bar-inner{display:flex;align-items:flex-start;justify-content:center;gap:clamp(6px,2.4vw,16px);padding:11px 12px 9px;scrollbar-width:none;border-radius:34px;max-width:100%;overflow-x:auto;background:var(--cu-bar);border:1px solid var(--cu-line);}
            .cu-ctl{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:52px;flex-shrink:0;color:var(--cu-fg);}
            .cu-ctl-btn{width:50px;height:50px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--cu-soft2);color:var(--cu-fg);transition:transform .12s ease,background .15s ease,color .15s ease;}
            .cu-ctl:active .cu-ctl-btn{transform:scale(.92);}
            .cu-ctl-label{font-size:10.5px;font-weight:600;line-height:1;white-space:nowrap;}
            .cu-ctl.on .cu-ctl-btn{background:var(--cu-fg);color:var(--cu-bg);}
            .cu-ctl.accent .cu-ctl-btn{background:#1e90ff;color:#fff;}
            .cu-ctl.end .cu-ctl-btn{background:#ef4444;color:#fff;box-shadow:none;}
            .cu-ctl.end{color:var(--cu-endtxt);}
            .cu-ctl.accept .cu-ctl-btn{background:#22c55e;color:#fff;box-shadow:0 6px 18px rgba(34,197,94,.45);}
            .cu-ctl.accept{color:var(--cu-accepttxt);}
            .cu-sheet{background:var(--cu-sheet);color:var(--cu-fg);}
            .cu-paper{background:var(--cu-sheet);color:var(--cu-fg);border-radius:22px;overflow:hidden;}
            .cu-toast{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 72px);transform:translateX(-50%);z-index:99999;max-width:min(88vw,360px);padding:10px 16px;border-radius:999px;background:rgba(15,23,42,.95);color:#fff;font-size:13px;font-weight:600;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;animation:cuToast 3.2s ease forwards;}
            @keyframes cuToast{0%{opacity:0;transform:translate(-50%,-8px);}8%,86%{opacity:1;transform:translate(-50%,0);}100%{opacity:0;transform:translate(-50%,-6px);}}

            /* ---- Call, meeting and lecture screens: rebuilt look (white / dark base, blue glow, lifted control sheet) ---- */
                        .cu-top{padding-top:8px;padding-bottom:6px;}
            .cu-status{background:transparent !important;border:0 !important;box-shadow:none !important;padding:0 !important;}
            .cu-quick{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:0 16px 6px;position:relative;z-index:2;}
            .cu-tile{border-radius:26px;}
            .cu-tile.cu-speaking,.cu-pip.cu-speaking{outline:3px solid #1e90ff;outline-offset:-3px;}
            .cu-pip{border:3px solid var(--cu-bg);border-radius:20px;box-shadow:0 8px 22px rgba(30,60,140,.28);}
            .cu-voice-name{font-family:'Gendy','Montserrat',sans-serif;font-size:24px;}
            .cu-bar{padding:6px 12px calc(env(safe-area-inset-bottom,0px) + 14px);}
            .cu-bar-inner{width:100%;max-width:560px;flex-wrap:wrap;justify-content:space-around;gap:10px 4px;padding:14px 12px 14px;border-radius:30px;background:var(--cu-sheet);border:1px solid var(--cu-line);box-shadow:0 12px 36px rgba(30,60,140,.18);}
            body.dark-mode .cu-bar-inner{box-shadow:none;}
            .cu-ctl-btn{background:var(--cu-soft);}
            .cu-ctl.on .cu-ctl-btn{background:linear-gradient(#1e90ff,#1e90ff);color:#fff;}
            .cu-bar:not(.cu-bar-incoming) .cu-ctl.end{flex:0 0 100%;flex-direction:row;justify-content:center;align-items:center;gap:10px;height:50px;margin-top:4px;border-radius:999px;background:#ef4444;color:#fff;box-shadow:0 8px 18px rgba(239,68,68,.35);}
            .cu-bar:not(.cu-bar-incoming) .cu-ctl.end .cu-ctl-btn{width:auto;height:auto;background:transparent;}
            .cu-bar:not(.cu-bar-incoming) .cu-ctl.end .cu-ctl-btn svg{width:22px;height:22px;}
            .cu-bar:not(.cu-bar-incoming) .cu-ctl.end .cu-ctl-label{font-size:14px;font-weight:700;}
            .cu-bar-incoming .cu-bar-inner{background:transparent;border:0;box-shadow:none;flex-wrap:nowrap;max-width:none;}
            .cu-bar-incoming .cu-ctl-btn{width:68px;height:68px;}
            .cu-bar-incoming .cu-ctl.end .cu-ctl-btn{background:#ef4444;box-shadow:0 10px 22px rgba(239,68,68,.38);}
            .cu-bar-incoming .cu-ctl.accept .cu-ctl-btn{background:linear-gradient(135deg,#22c55e,#16a34a);}
            .cu-bar-incoming .cu-ctl-label{font-size:12.5px;}
            @media (min-width:1100px){
              .cu-bar button.cu-ctl{width:auto;height:auto;}
              #call-controls-bar button.cu-ctl{width:auto;height:auto;}
              .cu-bar:not(.cu-bar-incoming) .cu-bar-inner{width:100%;max-width:440px;}
              #call-controls-bar button.cu-ctl .cu-ctl-btn{width:54px;height:54px;}
              #call-controls-bar button.cu-ctl.end{width:100%;}
              #call-controls-bar button.cu-ctl.end .cu-ctl-btn{width:auto;height:auto;}
              .cu-bar-incoming .cu-bar-inner{gap:90px !important;}
            }

            /* ---- Rebuilt layouts: pill control bar, labelled voice panel, tile sheets, speaker view ---- */
            body{--cu-ic:#4b5563;--cu-g1:#1e90ff;--cu-g2:#4169e1;--cu-av-bg:#e2e5ea;--cu-av-fg:#4b5563;}
            body.dark-mode{--cu-av-bg:#2b2b2b;--cu-av-fg:#c4c4c4;--cu-ic:#c4c4c4;--cu-g1:#1457a8;--cu-g2:#263f8c;--cu-blue-soft:rgba(20,87,168,.18);}
            .cu-glass,.cu-pill{color:var(--cu-ic);}
            .cu-ctl:not(.end):not(.accept):not(.on):not(.accent) .cu-ctl-btn{color:var(--cu-ic);}
            .cu-glass .cu-count,.cu-ctl.accent .cu-ctl-btn,.cu-tg{background:var(--cu-g1);}
            .cu-tile.cu-speaking,.cu-pip.cu-speaking{outline-color:var(--cu-g1);}
            .cu-avatar,.cu-voice-avatar{background:var(--cu-av-bg) !important;color:var(--cu-av-fg) !important;}
            .cu-avatar span[style*="letter-spacing"],.cu-voice-avatar span[style*="letter-spacing"]{color:var(--cu-av-fg) !important;}
            .cu-voice-avatar span[style*="letter-spacing"]{font-size:clamp(40px,13vw,66px) !important;}
            .cu-voice-avatar{box-shadow:0 0 0 14px rgba(100,110,125,.12),0 0 0 30px rgba(100,110,125,.06);}
            .cu-ring{border-color:rgba(100,110,125,.30);}
            body.dark-mode .cu-voice-avatar{box-shadow:0 0 0 14px rgba(255,255,255,.05),0 0 0 30px rgba(255,255,255,.025);}
            body.dark-mode .cu-ring{border-color:rgba(255,255,255,.16);}
            .cu-incoming{background:var(--cu-bg) !important;}
            .cu-inpanel{flex-shrink:0;margin:0 12px calc(env(safe-area-inset-bottom,0px) + 14px);padding:16px 12px 14px;border-radius:30px;background:var(--cu-sheet);border:1px solid var(--cu-line);box-shadow:0 12px 36px rgba(0,0,0,.10);}
            body.dark-mode .cu-inpanel{box-shadow:none;}
            .cu-inpanel .cu-bar{padding:0;}
            .cu-inpanel .cu-bar-incoming .cu-bar-inner{gap:64px !important;padding:0;justify-content:center;}
            .cu-inpanel .cu-quick{padding:14px 0 0;}
            @media (min-width:700px){.cu-inpanel{width:100%;max-width:440px;align-self:center;}}
            /* pill bar (video calls, meetings, class sessions) */
            .cu-bar .cu-bar-inner.cu-pillbar{display:flex;flex-wrap:nowrap;width:auto;max-width:100%;justify-content:center;gap:10px;padding:8px;border-radius:999px;box-shadow:0 10px 28px rgba(0,0,0,.14);overflow:visible;}
            body.dark-mode .cu-bar .cu-bar-inner.cu-pillbar{box-shadow:0 10px 28px rgba(0,0,0,.45);}
            .cu-pillbar .cu-ctl{min-width:0;gap:0;}
            .cu-pillbar .cu-ctl-label{display:none;}
            .cu-pillbar .cu-ctl-btn{width:46px;height:46px;background:var(--cu-soft);}
            .cu-pillbar .cu-ctl.on .cu-ctl-btn{background:var(--cu-fg);color:var(--cu-bg);}
            .cu-bar .cu-bar-inner.cu-pillbar .cu-ctl.end{flex:none;width:auto;height:auto;margin:0;padding:0;border-radius:50%;background:transparent;box-shadow:none;}
            .cu-bar .cu-bar-inner.cu-pillbar .cu-ctl.end .cu-ctl-btn{width:46px;height:46px;background:#ef4444;color:#fff;}
            /* labelled panel for voice calls */
            .cu-bar .cu-bar-inner.cu-voicegrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;max-width:420px;padding:16px 10px 14px;border-radius:28px;overflow:visible;}
            .cu-voicegrid .cu-ctl{min-width:0;width:100%;}
            .cu-voicegrid .cu-ctl-btn{width:56px;height:56px;}
            .cu-voicegrid .cu-ctl.on .cu-ctl-btn{background:var(--cu-fg);color:var(--cu-bg);}
            .cu-bar .cu-bar-inner.cu-voicegrid .cu-ctl.end{flex:none;width:100%;height:auto;margin:0;padding:0;border-radius:0;background:transparent;box-shadow:none;flex-direction:column;}
            .cu-bar .cu-bar-inner.cu-voicegrid .cu-ctl.end .cu-ctl-btn{width:56px;height:56px;background:#ef4444;color:#fff;}
            .cu-bar .cu-bar-inner.cu-voicegrid .cu-ctl.end .cu-ctl-label{font-size:10.5px;font-weight:600;}
            @media (min-width:1100px){
              #call-controls-bar .cu-bar-inner.cu-pillbar,#lecture-controls-bar .cu-bar-inner.cu-pillbar{width:auto;max-width:none;gap:14px;padding:10px 14px;}
              #call-controls-bar .cu-pillbar button.cu-ctl,#lecture-controls-bar .cu-pillbar button.cu-ctl{width:auto;height:auto;}
              #call-controls-bar .cu-pillbar button.cu-ctl .cu-ctl-btn,#lecture-controls-bar .cu-pillbar button.cu-ctl .cu-ctl-btn{width:50px;height:50px;}
              #call-controls-bar .cu-pillbar button.cu-ctl.end,#lecture-controls-bar .cu-pillbar button.cu-ctl.end{width:auto;}
              #call-controls-bar .cu-pillbar button.cu-ctl.end .cu-ctl-btn,#lecture-controls-bar .cu-pillbar button.cu-ctl.end .cu-ctl-btn{width:50px;height:50px;}
              #call-controls-bar .cu-voicegrid button.cu-ctl{width:100%;}
              #call-controls-bar .cu-voicegrid button.cu-ctl .cu-ctl-btn,#call-controls-bar .cu-voicegrid button.cu-ctl.end .cu-ctl-btn{width:56px;height:56px;}
              #call-controls-bar .cu-voicegrid button.cu-ctl.end{width:100%;}
              .cu-grid{gap:12px;}
            }
            /* sheets: plain grey icons, tile grid, raise-hand pill */
            .cu-bsheet-row > :first-child{background:none !important;color:var(--cu-ic) !important;width:24px !important;height:24px !important;padding:0 !important;border-radius:0 !important;}
            .cu-bsheet-row.red > :first-child{background:none !important;color:#ef4444 !important;}
            .cu-bsheet{max-width:560px;}
            .cu-sheet-title{font-family:'Gendy','Montserrat',sans-serif;font-weight:700;font-size:20px;padding:6px 8px 4px;}
            .cu-tilegrid{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 6px;}
            .cu-tilegrid .cu-tile2{flex:0 0 calc((100% - 16px) / 3);min-width:0;}
            .cu-tilegrid4 .cu-tile2{flex-basis:calc((100% - 24px) / 4);}
            .cu-tile2{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:12px 4px;border-radius:16px;background:var(--cu-soft);color:var(--cu-fg);font-size:11px;font-weight:600;text-align:center;line-height:1.15;}
            .cu-tile2:active{background:var(--cu-soft2);}
            .cu-tile2-ic{color:var(--cu-ic);display:flex;}
            .cu-handpill{display:flex;align-items:center;justify-content:center;gap:8px;width:calc(100% - 12px);margin:8px 6px 0;height:46px;border-radius:999px;background:var(--cu-soft);color:var(--cu-fg);font-weight:700;font-size:14px;}
            .cu-handpill svg{color:var(--cu-ic);}
            .cu-handpill.on{background:var(--cu-fg);color:var(--cu-bg);}
            .cu-handpill.on svg{color:var(--cu-bg);}
            .cu-rowon{color:var(--cu-ic);display:flex;}
            .cu-wide-out{margin:10px 6px 0;height:46px;border-radius:999px;border:1px solid var(--cu-line);font-weight:600;font-size:14px;color:var(--cu-fg);width:calc(100% - 12px);}
            .cu-plist{overflow-y:auto;flex:1;min-height:0;padding:4px 0;}
            .cu-prow{display:flex;align-items:center;gap:12px;padding:10px 6px;border-bottom:1px solid var(--cu-line);}
            .cu-prow:last-child{border-bottom:0;}
            .cu-prow-av{width:38px;height:38px;border-radius:50%;background:var(--cu-av-bg);color:var(--cu-av-fg);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
            .cu-prow-tx{flex:1;min-width:0;display:flex;flex-direction:column;}
            .cu-prow-tx b{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
            .cu-prow-tx small{font-size:12px;color:var(--cu-sub);}
            .cu-prow-ic{display:flex;gap:10px;color:var(--cu-ic);}
            /* speaker view */
            .cu-spk{width:100%;height:100%;display:flex;flex-direction:column;gap:8px;min-height:0;}
            .cu-spk-main{flex:1 1 0%;min-height:0;}
            .cu-spk-strip{display:flex;gap:8px;height:92px;flex-shrink:0;overflow-x:auto;scrollbar-width:none;}
            .cu-spk-strip::-webkit-scrollbar{display:none;}
            .cu-spk-cell{width:92px;height:100%;flex-shrink:0;}
            .cu-spk-cell .cu-chip{font-size:10px;padding:2px 7px;left:5px;bottom:5px;}
            .cu-spk-cell .cu-corner{width:20px;height:20px;top:5px;right:5px;}
            .cu-spk-cell .cu-corner.cu-hand{left:5px;width:22px;height:22px;font-size:12px;}
            @media (min-width:1100px){.cu-spk-strip{height:120px;}.cu-spk-cell{width:150px;}}
          `;
          document.head.appendChild(st);
        }

        // Ringing screen shared by incoming calls and incoming class lectures.
        // o: { kicker, name, sub, avatar, declineAction, acceptAction, acceptIcon, acceptLabel }
        function cuIncomingHTML(o){
          ensureCallUiStyles();
          return `
            <div class="cu-screen cu-incoming" style="padding-top:var(--top-safe-pad);">
              <div class="cu-top">
                <button onclick="${o.declineAction}" title="Back" class="cu-glass">${IconBold('back', 'w-5 h-5')}</button>
                <div class="cu-title"><div class="cu-status" style="text-transform:uppercase;letter-spacing:.08em;font-weight:700;font-size:12px;">${escapeHtml(o.kicker)}</div></div>
                <div style="width:42px;height:42px;flex-shrink:0;"></div>
              </div>
              <div class="cu-stage">
                <div class="cu-voice">
                  <div class="cu-voice-avatar-wrap">
                    <span class="cu-ring"></span><span class="cu-ring" style="animation-delay:1.3s;"></span>
                    <div class="cu-voice-avatar bg-blue-50">${o.avatar}</div>
                  </div>
                  <div class="cu-voice-name" style="font-size:17px;line-height:1.2;margin-top:2px;">${escapeHtml(o.name)}</div>
                  <div class="cu-voice-sub" style="max-width:86%;white-space:normal;margin-top:-6px;">${escapeHtml(o.sub)}</div>
                </div>
              </div>
              <div class="cu-inpanel">
                <div class="cu-bar cu-bar-incoming">
                  <div class="cu-bar-inner">
                    ${cuCtlHTML({ onclick: o.declineAction, icon: 'phoneHangup', label: 'Decline', end: true })}
                    ${cuCtlHTML({ onclick: o.acceptAction, icon: o.acceptIcon, label: o.acceptLabel, accept: true })}
                  </div>
                </div>
                ${o.quick ? `<div class="cu-quick"><button onclick="messageIncomingCall()" class="cu-pill">${Icon('send','w-4 h-4')}<span>Message</span></button><button onclick="remindMeIncomingCall()" class="cu-pill">${Icon('clock','w-4 h-4')}<span>Remind me</span></button></div>` : ''}
              </div>
            </div>`;
        }

        // ---- Initials avatars (used whenever a person has no photo or their camera is off) ----
        function userInitials(name){
          const parts = String(name || '').replace(/^@/, '').trim().split(/\s+/).filter(Boolean);
          if (!parts.length) return '';
          const first = Array.from(parts[0])[0] || '';
          const last = parts.length > 1 ? (Array.from(parts[parts.length - 1])[0] || '') : '';
          return (first + last).toUpperCase();
        }
        function initialsBadgeHTML(initials, sizeCls){
          const m = /w-(\d+(?:\.\d+)?)/.exec(sizeCls || '');
          const px = Math.round((m ? parseFloat(m[1]) * 4 : 48) * 0.42);
          return `<span style="font-weight:700;font-size:${px}px;line-height:1;letter-spacing:.02em;color:#4b5563;">${escapeHtml(initials)}</span>`;
        }
        // Photo if there is one, otherwise the person's initials, otherwise the plain silhouette
        function callAvatarFor(c, sizeCls){
          if (c && c.photo) return avatarInnerHTML(c, sizeCls);
          const nm = callDisplayName(c);
          const ini = (nm && nm !== 'Unknown' && nm !== 'Someone') ? userInitials(nm) : '';
          return (ini && (avInitialsHTML(nm) || initialsBadgeHTML(ini, sizeCls))) || avatarInnerHTML(c, sizeCls);
        }
        function myCallInitials(){
          const nm = (typeof profileData !== 'undefined' && profileData) ? ((profileData.name || '').trim() || (profileData.username || '').trim()) : '';
          return userInitials(nm);
        }

        function callToast(text){
          ensureCallUiStyles();
          document.querySelectorAll('.cu-toast').forEach(t => t.remove()); // one at a time, never stacked
          const el = document.createElement('div');
          el.className = 'cu-toast';
          const _t = String(text || '');
          const _svg = (p) => `<span class="cu-toast-ic"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg></span>`;
          const _mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';
          const _ic = /^Muted/i.test(_t) ? _svg(_mic + '<path d="M3 3l18 18"/>')
            : /^Unmuted/i.test(_t) ? _svg(_mic)
            : /whiteboard/i.test(_t) ? _svg('<path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16l-1 4z"/>')
            : _svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/>');
          el.innerHTML = _ic + '<span class="cu-toast-tx"></span>';
          el.querySelector('.cu-toast-tx').textContent = _t;
          document.body.appendChild(el);
          setTimeout(() => el.remove(), 3300);
        }

        // One labelled round control. o: { id, onclick, icon, label, on, end, accent, title }
        function cuCtlInnerHTML(o){
          return `<span class="cu-ctl-btn">${o.icon === 'dotsH' ? '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.35" fill="currentColor" stroke="none"/></svg>' : (o.icon === 'handRaised' ? cuIconSvg('handRaised', 'w-6 h-6') : Icon(o.icon, 'w-6 h-6'))}</span><span class="cu-ctl-label">${escapeHtml(o.label || '')}</span>`;
        }
        function cuCtlClass(o){
          return 'cu-ctl' + (o.on ? ' on' : '') + (o.accent ? ' accent' : '') + (o.accept ? ' accept' : '') + (o.end ? ' end' : '');
        }
        function cuCtlHTML(o){
          return `<button ${o.id ? `id="${o.id}"` : ''} onclick="${o.onclick}" title="${escapeHtml(o.title || o.label || '')}" class="${cuCtlClass(o)}">${cuCtlInnerHTML(o)}</button>`;
        }
        function cuPatchCtl(id, o){
          const el = document.getElementById(id);
          if (!el) return;
          const cls = cuCtlClass(o), inner = cuCtlInnerHTML(o);
          if (el.className !== cls) el.className = cls;
          const ttl = o.title || o.label || '';
          if (el.title !== ttl) el.title = ttl;
          if (el._cuInner !== inner) { el.innerHTML = inner; el._cuInner = inner; }
        }

        // One participant tile. o: { media, hasVideo, avatar, bg, name, muted, hand, onclick, style, extra, large }
        function cuTileHTML(o){
          const tag = o.onclick ? 'button' : 'div';
          return `
            <${tag} ${o.onclick ? `onclick="${o.onclick}"` : ''} ${o.speakKey ? `data-speak="${o.speakKey}"` : ''} class="cu-tile" style="${o.style || ''}">
              ${o.media || ''}
              ${!o.hasVideo ? `<div class="cu-avatar ${o.large ? 'cu-avatar-lg' : ''} ${o.bg || 'bg-blue-50'}">${o.avatar || ''}</div>` : ''}
              ${o.hand ? `<span class="cu-corner cu-hand" style="color:#f59e0b;">${cuIconSvg('handRaised', 'w-4 h-4')}</span>` : ''}
              ${o.muted ? `<span class="cu-corner cu-mute">${Icon('micOff', 'w-3.5 h-3.5')}</span>` : ''}
              ${o.name ? `<span class="cu-chip">${escapeHtml(o.name)}</span>` : ''}
              ${o.extra || ''}
            </${tag}>`;
        }

        // Rows/columns for n tiles (portrait phones get tall single columns for 2 people)
        function cuGridLayout(n){
          const wide = window.innerWidth >= 700;
          if (n <= 1) return { cols: 1, rows: 1 };
          if (n === 2) return wide ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
          if (n <= 4) return { cols: 2, rows: 2 };
          if (n <= 6) return wide ? { cols: 3, rows: 2 } : { cols: 2, rows: 3 };
          const cols = wide ? 4 : 3;
          return { cols, rows: Math.ceil(n / cols), scroll: true };
        }

        function cuGridHTML(tiles){
          const lay = cuGridLayout(tiles.length);
          const style = lay.scroll
            ? `grid-template-columns:repeat(${lay.cols},minmax(0,1fr));grid-auto-rows:minmax(130px,1fr);overflow-y:auto;align-content:start;`
            : `grid-template-columns:repeat(${lay.cols},minmax(0,1fr));grid-template-rows:repeat(${lay.rows},minmax(0,1fr));`;
          const spanLast = !lay.scroll && lay.cols === 2 && tiles.length % 2 === 1;
          return `<div class="cu-grid" style="${style}">${tiles.map((t, i) => (spanLast && i === tiles.length - 1) ? t.replace('class="cu-tile"', 'class="cu-tile" data-span="2"') : t).join('')}</div>`;
        }

        function myCallAvatarHTML(sizeCls){
          const photo = (typeof profileData !== 'undefined' && profileData) ? profileData.photo : null;
          if (!photo && myCallInitials()) return avInitialsHTML(avMe()) || initialsBadgeHTML(myCallInitials(), sizeCls || 'w-8 h-8');
          return avatarMediaHTML(photo, 'user', sizeCls || 'w-8 h-8 text-gray-500');
        }

        // ---- Admin tools: who can mute everyone, and the signal itself ----
        // Meetings: the host + admins. Group calls: the person who created the collaboration.
        // 1:1 calls have no admin.
        function callCanMuteAll(){
          const id = callState.convoId;
          if (!id) return false;
          if (isMeetingConvo(id)) return !!(activeMeeting && activeMeeting.isAdmin);
          if (window.CW && /^(collab-|c\d{12,}-[0-9a-f]{8,}$)/.test(String(id))) return CW.isAdmin(id);
          const meta = convoMeta[id];
          if (!meta || meta.icon !== 'users') return false;
          return meta.createdBy === 'me' || isMe(meta.createdBy);
        }

        function callAdminUserIds(){
          const id = callState.convoId;
          if (!id) return [];
          if (isMeetingConvo(id)) return (activeMeeting && activeMeeting.adminIds) || [];
          if (window.CW && /^(collab-|c\d{12,}-[0-9a-f]{8,}$)/.test(String(id))) return CW.adminIds(id);
          const meta = convoMeta[id];
          return (meta && meta.createdBy && meta.createdBy !== 'me') ? [meta.createdBy] : [];
        }

        function callMemberName(userId){
          const meta = convoMeta[callState.convoId] || {};
          const m = (meta.members || []).find(x => x.otherUserId === userId);
          return (m && m.name) || 'An admin';
        }

        let callEveryoneMuted = false;
        function muteEveryoneInCall(){
          if (!callCanMuteAll()) return;
          const others = Object.values(callPeers).filter(e => e.connected);
          if (!others.length) {
            const mCode = (isMeetingConvo(callState.convoId) && activeMeeting) ? activeMeeting.code : null;
            addNotif({ type: 'info', icon: 'users', name: 'Stittch', message: 'No one else is in the call yet', convoId: mCode ? null : callState.convoId, meetingCode: mCode });
            return;
          }
          callEveryoneMuted = others.some(e => !e.muted);
          sendCallSignal({ kind: callEveryoneMuted ? 'mute_all' : 'unmute_all', userId: myCallUserId });
          others.forEach(e => { e.muted = callEveryoneMuted; });
          callToast(callEveryoneMuted ? 'Muted everyone' : 'Unmuted everyone');
          refreshCallStage();
          try { const bar = document.getElementById('call-admin-bar'); if (bar) bar.outerHTML = callAdminBarHTML(); } catch (e) {}
        }


        // ---- Raise hand (meetings / group calls) ----
        function toggleCallHand(){
          callState.handRaised = !callState.handRaised;
          broadcastMyCallState();
          refreshCallStage();
          callToast(callState.handRaised ? 'Hand raised' : 'Hand lowered');
        }

        // ---- Flip front/back camera (swaps the video track live, peers keep their connection) ----
        // ---- One-to-one calls start as voice; either person can switch to video and back ----
        function callVideoSender(pc){
          const s = pc.getSenders().find(x => x.track && x.track.kind === 'video');
          if (s) return s;
          try { const t = pc.getTransceivers().find(t => t.receiver && t.receiver.track && t.receiver.track.kind === 'video' && t.sender && !t.sender.track && t.direction !== 'inactive'); return t ? t.sender : null; } catch (e) { return null; }
        }
        async function addCallCameraTrack(){
          let track = null;
          try {
            const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
            track = s.getVideoTracks()[0];
          } catch (e) { callToast("Couldn't turn on the camera"); return null; }
          if (!callState.convoId) { track.stop(); return null; }
          if (!callLocalStream) callLocalStream = new MediaStream();
          callLocalStream.getVideoTracks().forEach(t => { callLocalStream.removeTrack(t); t.stop(); });
          callLocalStream.addTrack(track);
          callState.facing = 'user';
          for (const [pid, e] of Object.entries(callPeers)) {
            if (!e.pc) continue;
            const snd = callVideoSender(e.pc);
            try {
              if (snd) {
                await snd.replaceTrack(track);
                // This side was only receiving video until now: it has to be opened for sending too, or the other person sees nothing
                const tr = e.pc.getTransceivers().find(x => x.sender === snd);
                if (!tr || tr.direction === 'sendrecv' || tr.direction === 'sendonly') continue;
                tr.direction = 'sendrecv';
                if (snd.setStreams) snd.setStreams(callLocalStream);
              } else e.pc.addTrack(track, callLocalStream);
              const offer = await e.pc.createOffer();
              await e.pc.setLocalDescription(offer);
              sendCallSignal({ kind: 'offer', sdp: offer, to: pid });
            } catch (er) { console.warn('add camera', er); }
          }
          return track;
        }
        function dropCallCameraTrack(){
          if (!callLocalStream) return;
          callLocalStream.getVideoTracks().forEach(t => { callLocalStream.removeTrack(t); t.stop(); });
          Object.values(callPeers).forEach(e => { const snd = e.pc && e.pc.getSenders().find(x => x.track && x.track.kind === 'video'); if (snd) snd.replaceTrack(null).catch(() => {}); });
        }
        function redrawCallScreen(){
          const screen = document.getElementById('call-screen');
          if (screen) screen.outerHTML = callHTML();
          attachCallLocalVideo();
          attachCallRemoteVideo();
        }
        async function switchCallToVideo(){
          if (!callState.convoId || callState.type === 'video' || callState.switching) return;
          const st = callState;
          st.switching = true;
          const t = await addCallCameraTrack();
          st.switching = false;
          if (!t || callState !== st) return;
          callState.type = 'video'; callState.camOff = false; callState.modeSwitched = true;
          if (callLocalStream && callLocalStream.getAudioTracks().length) callState.mediaError = null;
          applyCallTrackStates();
          sendCallSignal({ kind: 'call_mode', video: true });
          broadcastMyCallState();
          redrawCallScreen();
        }
        function switchCallToVoice(){
          if (!callState.convoId || callState.type !== 'video') return;
          dropCallCameraTrack();
          callState.type = 'audio'; callState.camOff = true; callState.swapped = false; callState.modeSwitched = true;
          sendCallSignal({ kind: 'call_mode', video: false });
          broadcastMyCallState();
          redrawCallScreen();
        }
        // The other person switched: show video with your camera off (tap Camera to join in), or go back to voice
        function onRemoteCallMode(video){
          if (!callState.convoId || isMeetingConvo(callState.convoId)) return;
          if (video && callState.type !== 'video') {
            callState.type = 'video';
            callState.camOff = !(callLocalStream && callLocalStream.getVideoTracks().length);
            redrawCallScreen();
            callToast('Video is on. Tap Start video to turn yours on.');
          } else if (!video && callState.type === 'video') {
            dropCallCameraTrack();
            callState.type = 'audio'; callState.camOff = true; callState.swapped = false;
            redrawCallScreen();
            callToast('Switched to a voice call');
          }
        }

        async function flipCallCamera(){
          if (!callLocalStream || callState.camOff) return;
          const next = callState.facing === 'environment' ? 'user' : 'environment';
          const old = callLocalStream.getVideoTracks()[0];
          // Most phones only let one app stream use the camera, so the old track is released first
          if (old) { callLocalStream.removeTrack(old); old.stop(); }
          let nt = null;
          try {
            const ns = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: next } }, audio: false });
            nt = ns.getVideoTracks()[0];
          } catch (e1) {
            try {
              const ns = await navigator.mediaDevices.getUserMedia({ video: { facingMode: next }, audio: false });
              nt = ns.getVideoTracks()[0];
            } catch (e2) {
              try {
                const back = await navigator.mediaDevices.getUserMedia({ video: { facingMode: callState.facing === 'environment' ? 'environment' : 'user' }, audio: false });
                nt = back.getVideoTracks()[0];
              } catch (e3) { nt = null; }
              callToast("Couldn't switch camera");
              if (nt) { /* restored the previous camera */ } 
              if (!nt) return;
            }
          }
          if (!nt) return;
          callLocalStream.addTrack(nt);
          Object.values(callPeers).forEach(e => {
            const sender = e.pc && e.pc.getSenders().find(x => x.track ? x.track.kind === 'video' : false);
            if (sender) sender.replaceTrack(nt).catch(() => {});
          });
          if (nt.getSettings && nt.getSettings().facingMode) callState.facing = nt.getSettings().facingMode === 'environment' ? 'environment' : 'user';
          else callState.facing = next;
          applyCallTrackStates();
          attachCallLocalVideo();
        }

        // ---- Speaking ring: green outline on whoever is talking (calls, meetings and lectures) ----
        let cuAudioCtx = null;
        const cuSpeakProbes = {};
        const cuSpeakLast = {};
        function cuSpeakLevel(key, stream){
          if (!stream || !stream.getAudioTracks().length) return 0;
          const id = key + ':' + stream.id;
          let pr = cuSpeakProbes[id];
          if (!pr) {
            try {
              const Ctx = window.AudioContext || window.webkitAudioContext;
              if (!Ctx) return 0;
              cuAudioCtx = cuAudioCtx || new Ctx();
              if (cuAudioCtx.state === 'suspended') cuAudioCtx.resume().catch(() => {});
              const an = cuAudioCtx.createAnalyser();
              an.fftSize = 512;
              cuAudioCtx.createMediaStreamSource(stream).connect(an);
              pr = cuSpeakProbes[id] = { an, buf: new Uint8Array(an.fftSize), key };
            } catch (e) { return 0; }
          }
          pr.an.getByteTimeDomainData(pr.buf);
          let sum = 0;
          for (let i = 0; i < pr.buf.length; i++) { const v = (pr.buf[i] - 128) / 128; sum += v * v; }
          return Math.sqrt(sum / pr.buf.length);
        }
        function cuSpeakTick(){
          const srcs = [];
          if (typeof callState !== 'undefined' && callState && callState.convoId) {
            if (callLocalStream) srcs.push(['local', callLocalStream, !!callState.muted]);
            Object.keys(callPeers).forEach(pid => { const e = callPeers[pid]; if (e && e.stream) srcs.push([pid, e.stream, !!e.muted]); });
          }
          if (typeof liveLectureState !== 'undefined' && liveLectureState.connected) {
            if (typeof lectureLocalStream !== 'undefined' && lectureLocalStream) srcs.push(['local', lectureLocalStream, !!liveLectureState.muted]);
            if (typeof lectureRemoteStreams !== 'undefined') Object.keys(lectureRemoteStreams).forEach(pid => {
              const p = (typeof lecturePresence !== 'undefined' && lecturePresence[pid]) || {};
              srcs.push([pid, lectureRemoteStreams[pid], !!p.muted]);
            });
          }
          const now = Date.now(), live = {};
          srcs.forEach(([key, stream, muted]) => {
            live[key + ':' + stream.id] = true;
            if (!muted && cuSpeakLevel(key, stream) > 0.035) cuSpeakLast[key] = now;
            if (muted) cuSpeakLast[key] = 0;
          });
          Object.keys(cuSpeakProbes).forEach(id => { if (!live[id]) delete cuSpeakProbes[id]; });
          document.querySelectorAll('[data-speak]').forEach(el => {
            el.classList.toggle('cu-speaking', now - (cuSpeakLast[el.getAttribute('data-speak')] || 0) < 600);
          });
        }
        setInterval(cuSpeakTick, 250);

        function broadcastMyCallState(){
          sendCallSignal({ kind: 'state', muted: !!callState.muted, camOff: !!callState.camOff, hand: !!callState.handRaised });
        }

        // Patch a connected 1:1 call in place (name chip, avatar, picture-in-picture, status line) so the
        // remote video is never rebuilt, which is what made the screen blink on every Mute / Camera tap
        function patchCallStageInPlace(stage){
          if (typeof isGroupCallConvo === 'function' && isGroupCallConvo(callState.convoId)) return false;
          if (!callState.connected) return false;
          const tmp = document.createElement('div');
          tmp.innerHTML = callStageHTML();
          if (callState.type === 'video') {
            const oldTile = stage.querySelector(':scope .cu-stage > .cu-tile, :scope > .cu-tile');
            const newTile = tmp.querySelector(':scope > .cu-tile') || tmp.querySelector('.cu-tile');
            const oldVid = oldTile && oldTile.querySelector(':scope > #call-remote-video');
            const newVid = newTile && newTile.querySelector(':scope > #call-remote-video');
            if (!oldTile || !newTile || !oldVid || !newVid) return false;
            oldTile.classList.toggle('cu-swap', !!callState.swapped);
            oldTile.classList.toggle('cu-moved', !!callState.pipPos);
            if (callState.pipPos) { oldTile.style.setProperty('--pip-x', callState.pipPos.x + '%'); oldTile.style.setProperty('--pip-y', callState.pipPos.y + '%'); }
            oldVid.className = newVid.className;
            oldTile.querySelectorAll(':scope > .cu-avatar').forEach(e => e.remove());
            const newAv = newTile.querySelector(':scope > .cu-avatar');
            if (newAv) oldVid.after(newAv);
            const oldChip = oldTile.querySelector(':scope > .cu-chip'), newChip = newTile.querySelector(':scope > .cu-chip');
            if (oldChip && newChip) oldChip.replaceWith(newChip); else if (oldChip) oldChip.remove(); else if (newChip) oldTile.appendChild(newChip);
            const oldPip = oldTile.querySelector(':scope > .cu-pip'), newPip = newTile.querySelector(':scope > .cu-pip');
            if (oldPip && newPip) { oldPip.replaceWith(newPip); attachCallLocalVideo(); }
            return true;
          }
          const oSub = stage.querySelector('.cu-voice-sub'), nSub = tmp.querySelector('.cu-voice-sub');
          if (oSub && nSub) { oSub.innerHTML = nSub.innerHTML; return true; }
          return false;
        }

        function refreshCallStage(){
          const stage = document.getElementById('call-stage-wrap');
          if (!stage) return;
          try { if (patchCallStageInPlace(stage)) return; } catch (e) {}
          stage.innerHTML = callStageHTML();
          attachCallLocalVideo();
          attachCallRemoteVideo();
        }

        function refreshCallControls(){
          const bar = document.getElementById('call-controls-bar');
          if (!bar) return;
          // Update the buttons where they are, so tapping Mute / Camera never rebuilds (and flashes) the bar
          const mute = document.getElementById('call-mute-btn');
          const sec = document.getElementById('call-secondary-btn');
          if (mute && sec && bar.querySelector('.cu-bar-inner')) {
            const isVideo = callState.type === 'video';
            cuPatchCtl('call-mute-btn', { id: 'call-mute-btn', onclick: "toggleCallControl('muted')", icon: callState.muted ? 'micOff' : 'mic', label: callState.muted ? 'Unmute' : 'Mute', on: callState.muted });
            cuPatchCtl('call-secondary-btn', isVideo
              ? { id: 'call-secondary-btn', onclick: "toggleCallControl('camOff')", icon: callState.camOff ? 'cameraOff' : 'video', label: callState.camOff ? 'Start video' : 'Camera', on: callState.camOff }
              : { id: 'call-secondary-btn', onclick: "toggleCallControl('speaker')", icon: 'volume', label: 'Speaker', on: callState.speaker });
            cuPatchCtl('call-more-btn', callMoreBtnSpec());
            const more = document.getElementById('meeting-more-btn');
            if (more && typeof meetingSheet !== 'undefined') cuPatchCtl('meeting-more-btn', { id: 'meeting-more-btn', onclick: 'toggleMeetingMenu()', icon: 'dotsH', label: 'More', on: !!meetingSheet });
            return;
          }
          bar.innerHTML = callControlsHTML();
        }

        // ---- Stage (1:1 and group) ----
        // While a 1:1 call is still ringing (voice, or video before the camera shows), the status
        // ("Calling...") sits in the middle under the name instead of in the header.
        function callStatusInMiddle(){
          try {
            if (callState.connected || isGroupCallConvo(callState.convoId)) return false;
            return true;
          } catch (e) { return false; }
        }
        function callRingStatusText(){
          if (callState.statusOverride) return escapeHtml(callState.statusOverride);
          return callState.type === 'video' ? '' : 'Calling\u2026';
        }

        const CALL_FLIP_ICON = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M8.6 12.6a3.4 3.4 0 0 1 6-1.8"/><path d="M15.4 13.4a3.4 3.4 0 0 1-6 1.8"/><path d="M14.9 8.9l-.3 1.9-1.9-.3"/><path d="M9.1 17.1l.3-1.9 1.9.3"/></svg>';
        function callStageHTML(){
          const meta = convoMeta[callState.convoId] || { icon: 'user', avatarBg: 'bg-gray-100', name: 'Unknown' };
          const isVideo = callState.type === 'video';
          const showLocalVideo = isVideo && callLocalStream && !callState.camOff && !callState.mediaError;

          if (isGroupCallConvo(callState.convoId)) return groupCallStageHTML(meta, isVideo, showLocalVideo);

          const entry = Object.values(callPeers)[0];
          const remoteStream = entry && entry.stream;
          const speakKey = Object.keys(callPeers)[0] || '';
          const peerMuted = !!(entry && entry.muted);
          const peerCamOff = !!(entry && entry.camOff);

          if (callState.connected) {
            const showRemoteVideo = isVideo && remoteStream && remoteStream.getVideoTracks().length > 0 && !peerCamOff;

            if (isVideo) {
              const pip = `
                <div class="cu-pip" data-speak="local" onclick="toggleCallVideoSwap(true)">
                  ${showLocalVideo ? `<span class="cu-flip" title="Flip camera" style="right:6px;bottom:6px;width:28px;height:28px;" onclick="event.stopPropagation();flipCallCamera()">${CALL_FLIP_ICON}</span>` : ''}
                  <video id="call-local-video" autoplay playsinline muted class="${showLocalVideo ? '' : 'hidden'}" style="transform:scaleX(-1);"></video>
                  ${!showLocalVideo ? (callState.mediaError ? `<span class="text-white/70 text-[10px] font-semibold text-center px-2">${escapeHtml(callState.mediaError)}</span>` : `<span class="cu-avatar ${'bg-blue-100'}" style="width:56%;">${myCallAvatarHTML('w-12 h-12')}</span>`) : ''}
                  ${callState.muted ? `<span class="cu-corner cu-mute" style="top:6px;right:6px;width:22px;height:22px;">${Icon('micOff', 'w-3 h-3')}</span>` : ''}
                </div>`;
              return `
                <div class="cu-tile${callState.swapped ? ' cu-swap' : ''}${callState.pipPos ? ' cu-moved' : ''}" data-speak="${speakKey}" style="width:100%;height:100%;border-radius:26px;${callState.pipPos ? `--pip-x:${callState.pipPos.x}%;--pip-y:${callState.pipPos.y}%;` : ''}">
                  <video id="call-remote-video" autoplay playsinline class="${showRemoteVideo ? '' : 'hidden'}" onclick="toggleCallVideoSwap(false)"></video>
                  ${!showRemoteVideo ? `<div class="cu-avatar cu-avatar-lg ${meta.avatarBg || 'bg-gray-100'}">${callAvatarFor(meta, 'w-12 h-12')}</div>` : ''}
                  ${entry ? `<span class="cu-chip" style="left:12px;top:12px;bottom:auto;">${escapeHtml(callDisplayName(meta))}${peerMuted ? ' · Muted' : ''}</span>` : ''}
                  ${pip}
                </div>`;
            }

            return `
              <div class="cu-voice">
                <div class="cu-voice-avatar-wrap">
                  <span class="cu-ring"></span><span class="cu-ring" style="animation-delay:1.3s;"></span>
                  <div class="cu-voice-avatar ${meta.avatarBg || 'bg-gray-100'}">${callAvatarFor(meta, 'w-16 h-16')}</div>
                </div>
                <div class="cu-voice-sub">${peerMuted ? `${Icon('micOff', 'w-3.5 h-3.5')} Muted` : 'Voice call'}</div>
                <audio id="call-remote-audio" autoplay playsinline class="hidden"></audio>
              </div>`;
          }

          // Ringing / connecting
          if (showLocalVideo) {
            return `
              <div class="cu-tile" data-speak="${speakKey}" style="width:100%;height:100%;border-radius:26px;">
                <video id="call-local-video" autoplay playsinline muted style="transform:scaleX(-1);"></video>
                <div class="cu-voice-sub" style="position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);justify-content:center;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.55);font-size:15px;">${callRingStatusText()}</div>
                <span class="cu-chip">You</span>
              </div>`;
          }
          return `
            <div class="cu-voice">
              <div class="cu-voice-avatar-wrap">
                <span class="cu-ring"></span><span class="cu-ring" style="animation-delay:1.3s;"></span>
                <div class="cu-voice-avatar ${meta.avatarBg || 'bg-gray-100'}">${callAvatarFor(meta, 'w-16 h-16')}</div>
              </div>
              <div class="cu-voice-sub" style="margin-top:34px;">${callRingStatusText()}</div>
            </div>`;
        }

        // Which participant (if any) is pinned full screen inside a group call
        let groupCallFullscreenId = null;
        let groupCallSpotlightId = null;
        function setGroupCallSpotlight(id){ groupCallSpotlightId = id; refreshCallStage(); }

        function openGroupCallFullscreen(id){
          groupCallFullscreenId = id;
          refreshCallStage();
        }

        function closeGroupCallFullscreen(){
          groupCallFullscreenId = null;
          refreshCallStage();
        }

        function groupCallStageHTML(meta, isVideo, showLocalVideo){
          const connected = Object.keys(callPeers)
            .map(pid => ({ peerId: pid, ...callPeers[pid] }))
            .filter(e => e.connected && e.stream);
          const others = (meta.members || []).filter(m => !m.mine);

          function memberFor(userId){
            return others.find(m => m.otherUserId === userId) || { name: 'Someone', avatarBg: 'bg-gray-100', icon: 'user' };
          }

          function remoteSpec(e){
            const m = memberFor(e.userId);
            const hasVideo = isVideo && e.stream.getVideoTracks().length > 0 && !e.camOff;
            return {
              // The <audio> element carries the sound, so the video element stays muted (no doubled audio)
              media: `<video id="call-remote-video-${e.peerId}" autoplay playsinline muted class="${hasVideo ? '' : 'hidden'}"></video>
                      <audio id="call-remote-audio-${e.peerId}" autoplay playsinline class="hidden"></audio>`,
              hasVideo, avatar: callAvatarFor(m, 'w-12 h-12'), bg: m.avatarBg || 'bg-gray-100',
              name: m.name, muted: !!e.muted, hand: !!e.hand, speakKey: e.peerId
            };
          }
          function localSpec(){
            return {
              media: showLocalVideo ? `<video id="call-local-video" autoplay playsinline muted style="transform:scaleX(-1);"></video>` : '',
              hasVideo: !!showLocalVideo, avatar: myCallAvatarHTML('w-12 h-12 text-gray-500'), bg: 'bg-blue-100',
              name: 'You', muted: !!callState.muted, hand: !!callState.handRaised, speakKey: 'local',
              extra: showLocalVideo ? `<span class="cu-flip" title="Flip camera" onclick="event.stopPropagation();flipCallCamera()"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg></span>` : ''
            };
          }

          // Whoever was pinned full screen may have since left the call -- fall back to the grid.
          if (groupCallFullscreenId && groupCallFullscreenId !== 'local' && !connected.some(e => e.peerId === groupCallFullscreenId)) {
            groupCallFullscreenId = null;
          }

          if (groupCallFullscreenId) {
            const isLocalPinned = groupCallFullscreenId === 'local';
            const pinnedEntry = isLocalPinned ? null : connected.find(e => e.peerId === groupCallFullscreenId);
            const spec = isLocalPinned ? localSpec() : remoteSpec(pinnedEntry);
            // No extra back arrow over the tile (it sat on top of the raised hand); tapping the big tile goes back to everyone
            const back = '';
            spec.onclick = 'closeGroupCallFullscreen()';
            // Everyone else's audio must keep playing while one person is pinned
            const otherSinks = connected.filter(e => e.peerId !== groupCallFullscreenId)
              .map(e => `<audio id="call-remote-audio-${e.peerId}" autoplay playsinline class="hidden"></audio>`).join('');
            return `
              <div style="width:100%;height:100%;">
                ${cuTileHTML(Object.assign(spec, { large: true, style: 'width:100%;height:100%;border-radius:26px;', extra: (spec.extra || '') + back }))}
                <div class="hidden">${otherSinks}</div>
              </div>`;
          }

          const tileCount = connected.length + 1;

          // Nobody else has joined yet
          if (tileCount <= 1) {
            return cuTileHTML(Object.assign(localSpec(), {
              large: true, onclick: "openGroupCallFullscreen('local')", style: 'width:100%;height:100%;border-radius:26px;',
              extra: (localSpec().extra || '') + `<div style="position:absolute;left:0;right:0;top:16px;text-align:center;font-size:12.5px;color:var(--cu-sub);">Waiting for others to join…</div>`
            }));
          }

          // Phone video calls (full screen): everyone fills the screen edge to edge
          if (isVideo && window.innerWidth < 1100) {
            const sinks = '';
            const selfPip = () => {
              const L = localSpec();
              return `<div class="cu-pip cu-gpip" data-speak="local" onclick="openGroupCallFullscreen('local')">
                ${showLocalVideo ? `<span class="cu-flip" title="Flip camera" onclick="event.stopPropagation();flipCallCamera()">${CALL_FLIP_ICON}</span>` : ''}
                ${L.media || ''}${!L.hasVideo ? `<span class="cu-avatar ${L.bg}" style="width:56%;">${L.avatar}</span>` : ''}
                ${callState.muted ? `<span class="cu-corner cu-mute">${Icon('micOff', 'w-3 h-3')}</span>` : ''}
              </div>`;
            };
            const tileOf = (e, extraCls) => cuTileHTML(Object.assign(remoteSpec(e), { onclick: `openGroupCallFullscreen('${e.peerId}')`, style: 'width:100%;height:100%;border-radius:0;' })).replace('class="cu-tile"', 'class="cu-tile' + (extraCls || '') + '"');
            const n = connected.length;
            if (n <= 4) {
              // a few people: big tiles, your own picture in the corner
              const cols = n <= 2 ? 1 : 2, rows = n <= 2 ? n : 2;
              return `<div class="cu-fgrid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr);">${connected.map(e => `<div class="cu-fcell${n === 3 && e === connected[2] ? ' cu-fwide' : ''}">${tileOf(e)}</div>`).join('')}</div>${selfPip()}`;
            }
            // many people: whoever is talking on top, everyone else in a grid of three that scrolls
            if (!groupCallSpotlightId || groupCallSpotlightId === 'local' || !connected.some(e => e.peerId === groupCallSpotlightId)) groupCallSpotlightId = connected[0].peerId;
            const main = connected.find(e => e.peerId === groupCallSpotlightId);
            const rest = connected.filter(e => e !== main);
            const SHOW = 10;
            const L = localSpec();
            const me = cuTileHTML(Object.assign(L, { onclick: "openGroupCallFullscreen('local')", style: 'width:100%;height:100%;border-radius:0;', extra: showLocalVideo ? `<span class="cu-flip cu-flip-s" title="Flip camera" onclick="event.stopPropagation();flipCallCamera()">${CALL_FLIP_ICON}</span>` : '' }));
            const cells = [me].concat(rest.slice(0, SHOW).map(e => cuTileHTML(Object.assign(remoteSpec(e), { onclick: `setGroupCallSpotlight('${e.peerId}')`, style: 'width:100%;height:100%;border-radius:0;' }))));
            const more = rest.length - SHOW;
            const hidden = rest.slice(SHOW).map(e => `<audio id="call-remote-audio-${e.peerId}" autoplay playsinline class="hidden"></audio>`).join('');
            return `<div class="cu-many">
                <div class="cu-many-top">${tileOf(main, ' cu-spk-on')}</div>
                <div class="cu-many-grid">${cells.map(t => `<div class="cu-fcell">${t}</div>`).join('')}${more > 0 ? `<button type="button" class="cu-fcell cu-fmore" onclick="${window.CT ? 'CT.people()' : ''}"><b>+${more}</b><span>more ${more === 1 ? 'person' : 'people'}</span></button>` : ''}</div>
                <div class="hidden">${hidden}</div>
              </div>`;
          }

          // Three or more people: one big speaker view with everyone else in a strip underneath.
          // Tap a small tile to bring that person up; tap the big one to fill the screen.
          if (tileCount >= 3) {
            if (!groupCallSpotlightId || groupCallSpotlightId === 'local' || !connected.some(e => e.peerId === groupCallSpotlightId)) groupCallSpotlightId = connected[0].peerId;
            const mainEntry = connected.find(e => e.peerId === groupCallSpotlightId);
            const mainTile = cuTileHTML(Object.assign(remoteSpec(mainEntry), { large: true, onclick: `openGroupCallFullscreen('${mainEntry.peerId}')`, style: 'width:100%;height:100%;border-radius:26px;' }));
            const strip = [cuTileHTML(Object.assign(localSpec(), { onclick: "openGroupCallFullscreen('local')", style: 'width:100%;height:100%;border-radius:18px;' }))]
              .concat(connected.filter(e => e.peerId !== groupCallSpotlightId).map(e => cuTileHTML(Object.assign(remoteSpec(e), { onclick: `setGroupCallSpotlight('${e.peerId}')`, style: 'width:100%;height:100%;border-radius:18px;' }))));
            const waitingN = others.length - connected.length;
            return `
              <div class="cu-spk">
                <div class="cu-spk-main">${mainTile}</div>
                <div class="cu-spk-strip">${strip.map(t => `<div class="cu-spk-cell">${t}</div>`).join('')}</div>
                ${waitingN > 0 ? `<div style="text-align:center;font-size:12px;color:var(--cu-sub);flex-shrink:0;">Waiting on ${waitingN} more member${waitingN === 1 ? '' : 's'}\u2026</div>` : ''}
              </div>`;
          }

          const tiles = [cuTileHTML(Object.assign(localSpec(), { onclick: "openGroupCallFullscreen('local')" }))]
            .concat(connected.map(e => cuTileHTML(Object.assign(remoteSpec(e), { onclick: `openGroupCallFullscreen('${e.peerId}')` }))));

          const waitingCount = others.length - connected.length;
          return `
            <div style="width:100%;height:100%;display:flex;flex-direction:column;gap:8px;min-height:0;">
              <div style="flex:1 1 0%;min-height:0;">${cuGridHTML(tiles)}</div>
              ${waitingCount > 0 ? `<div style="text-align:center;font-size:12px;color:var(--cu-sub);flex-shrink:0;">Waiting on ${waitingCount} more member${waitingCount === 1 ? '' : 's'}…</div>` : ''}
            </div>`;
        }

        // The "More" sheet on a normal call (add people, notes, messages, flip camera)
        let callSheetOpen = false;
        // One person on the call: "Add" brings someone else in. Group calls keep More (it holds their tools).
        function isOneToOneCall(){ return !!callState.convoId && !isGroupCallConvo(callState.convoId) && !isMeetingConvo(callState.convoId); }
        // The top right button of a one-to-one call: a camera on a voice call, a phone on a video call
        function callSwitchBtnHTML(cls){
          const v = callState.type === 'video', label = v ? 'Switch to voice call' : 'Switch to video call';
          return `<button type="button" id="call-switch-btn" onclick="${v ? 'switchCallToVoice()' : 'switchCallToVideo()'}" title="${label}" aria-label="${label}" class="${cls}">${Icon(v ? 'phoneOutline' : 'video', 'w-6 h-6')}</button>`;
        }
        function callMoreBtnSpec(){
          if (isOneToOneCall()) return { id: 'call-more-btn', onclick: 'openAddToCall()', icon: 'personPlus', label: 'Add', title: 'Add people' };
          return { id: 'call-more-btn', onclick: 'toggleCallMoreSheet()', icon: 'dotsH', label: 'More', on: !!callSheetOpen };
        }
        function callMoreSheetHTML(){
          if (!callSheetOpen || !callState.convoId || isMeetingConvo(callState.convoId)) return '';
          const isVideo = callState.type === 'video';
          const canFlip = isVideo && callLocalStream && !callState.camOff && !callState.mediaError;
          const tile = (icon, label, action) => `<button onclick="${action}" class="cu-tile2"><span class="cu-tile2-ic">${Icon(icon, 'w-6 h-6')}</span><span>${label}</span></button>`;
          if (window.CT) return `<div class="cu-backdrop" onclick="closeCallMoreSheet()"></div>${CT.sheetHTML()}`;
          return `<div class="cu-backdrop" onclick="closeCallMoreSheet()"></div>
            <div class="cu-bsheet">
              <div class="cu-bsheet-grab"></div>
              <div class="cu-tilegrid cu-tilegrid4">
                ${tile('personPlus', 'Add people', 'closeCallMoreSheet();openAddToCall()')}
                ${tile('edit', 'Call notes', 'closeCallMoreSheet();openCallNotes()')}
                ${tile('commentText', 'Messages', 'closeCallMoreSheet();callBannerMessage()')}
              </div>
            </div>`;
        }
        function updateCallMoreSheet(){
          const el = document.getElementById('call-sheets-region');
          if (el) el.innerHTML = callMoreSheetHTML();
          cuPatchCtl('call-more-btn', callMoreBtnSpec());
        }
        function toggleCallMoreSheet(){ callSheetOpen = !callSheetOpen; updateCallMoreSheet(); }
        function closeCallMoreSheet(){ callSheetOpen = false; updateCallMoreSheet(); }

        function callControlsHTML(){
          const isVideo = callState.type === 'video';
          const isMeetingCall = isMeetingConvo(callState.convoId);
          const ctls = [];
          // Video calls and meetings: one pill of round icons. Voice calls: a labelled panel.
          if (isVideo || isMeetingCall) {
            // Video calls and meetings use the same labelled bar as voice calls
            ctls.push(cuCtlHTML({ id: 'call-mute-btn', onclick: "toggleCallControl('muted')", icon: callState.muted ? 'micOff' : 'mic', label: callState.muted ? 'Unmute' : 'Mute', on: callState.muted }));
            ctls.push(cuCtlHTML({ id: 'call-secondary-btn', onclick: "toggleCallControl('camOff')", icon: callState.camOff ? 'cameraOff' : 'video', label: callState.camOff ? 'Start video' : 'Camera', on: callState.camOff }));
            ctls.push(cuCtlHTML(isMeetingCall ? { id: 'meeting-more-btn', onclick: 'toggleMeetingMenu()', icon: 'dotsH', label: 'More', on: !!meetingSheet } : callMoreBtnSpec()));
          } else {
            ctls.push(cuCtlHTML({ id: 'call-mute-btn', onclick: "toggleCallControl('muted')", icon: callState.muted ? 'micOff' : 'mic', label: callState.muted ? 'Unmute' : 'Mute', on: callState.muted }));
            ctls.push(cuCtlHTML({ id: 'call-secondary-btn', onclick: "toggleCallControl('speaker')", icon: 'volume', label: 'Speaker', on: callState.speaker }));
            ctls.push(cuCtlHTML(callMoreBtnSpec()));
          }
          ctls.push(cuCtlHTML({ onclick: 'endCall()', icon: 'phoneHangup', label: isMeetingCall ? 'Leave' : 'End', end: true, title: isMeetingCall ? 'Leave meeting' : 'End call' }));
          return `<div class="cu-bar-inner cu-voicegrid${ctls.length === 5 ? ' cu-v5' : ''}">${ctls.join('')}</div>`;
        }

        function callAdminBarHTML(){
          if (!callState.connected || !callCanMuteAll()) return '';
          if (!Object.values(callPeers).some(e => e.connected)) return '';
          return `<div id="call-admin-bar" class="cu-adminbar"><button onclick="muteEveryoneInCall()" class="cu-pill">${Icon('muteAll', 'w-4 h-4')}<span>${callEveryoneMuted ? 'Unmute everyone' : 'Mute everyone'}</span></button></div>`;
        }

        function callHTML(){
          ensureCallUiStyles();
          const meta = convoMeta[callState.convoId] || { icon: 'user', avatarBg: 'bg-gray-100', name: 'Unknown' };
          const isVideo = callState.type === 'video';
          const isGroup = isGroupCallConvo(callState.convoId);
          const isMeetingCall = isMeetingConvo(callState.convoId);
          const peopleCount = Object.values(callPeers).filter(e => e.connected).length + 1;
          let statusHTML;
          if (callState.statusOverride) {
            statusHTML = `${escapeHtml(callState.statusOverride)}`;
          } else if (callState.connected) {
            statusHTML = `${(isMeetingCall || isGroup) ? `<span>${peopleCount} in ${isMeetingCall ? 'meeting' : 'call'}</span>` : ''}<span id="call-timer">${formatCallTime(callState.seconds)}</span>`;
          } else {
            statusHTML = `${isVideo ? 'Video calling…' : 'Calling…'}`;
          }
          const headRight = isMeetingCall
            ? `<button onclick="shareActiveMeetingLink()" title="Share meeting link" class="cu-glass">${Icon('link', 'w-5 h-5')}</button>`
            : `<div style="width:42px;height:42px;flex-shrink:0;"></div>`;
          // Desktop: the same breadcrumb page header as the live lecture session (name | call type), with the timer on the right and no extra back arrow
          const isDeskCall = window.innerWidth >= 1100;
          const callKindLabel = isMeetingCall ? 'Meeting' : ((isGroup ? 'Group ' : '') + (isVideo ? 'video call' : 'voice call')).replace(/^./, ch => ch.toUpperCase());
          const deskHeader = isDeskCall ? `<div id="call-header" class="ws-hdr ws-hdr-s ov-dcrumb-hdr lc-dhdr"><div class="ws-crumb"><button type="button" onclick="if(!(window.CT&&CT.back&&CT.back()))minimizeCall()"><span id="call-display-name">${escapeHtml(callDisplayName(meta))}</span></button><i>|</i><b>${callKindLabel}</b></div><div class="cu-status" style="flex-shrink:0;white-space:nowrap;gap:10px;">${callStatusInMiddle() ? '' : statusHTML}${isMeetingCall ? headRight : isGroup ? '' : callSwitchBtnHTML('cu-glass cu-switch')}</div></div>` : '';
          // Phone video calls fill the whole screen: two round buttons float on the video (shrink the call, people)
          const vFull = isVideo && !isDeskCall;
          const vMinIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4l-6 6M14 5v5h5"/><path d="M4 20l6-6M10 19v-5H5"/></svg>';
          const vPplIcon = typeof membersOutlineIcon === 'function' ? String(membersOutlineIcon('')).replace('<svg', '<svg width="24" height="24" style="width:24px;height:24px"') : Icon('users', 'w-6 h-6');
          const vPplAct = (isGroup && window.CT) ? 'CT.people()' : (isMeetingCall ? 'shareActiveMeetingLink()' : 'openAddToCall()');
          const vFullHeader = `<div id="call-header" class="cu-vtop">
                <button onclick="if(!(window.CT&&CT.back&&CT.back()))minimizeCall()" title="Shrink the call" aria-label="Shrink the call" class="cu-vc"><span class="cu-ic-min">${vMinIcon}</span><span class="cu-ic-back">${IconBold('back', 'w-6 h-6')}</span></button>
                <div class="cu-vtt"></div>
                ${(isGroup || isMeetingCall) ? `<button onclick="${vPplAct}" title="People on the call" aria-label="People on the call" class="cu-vc cu-vppl">${vPplIcon}</button>` : callSwitchBtnHTML('cu-vc cu-switch')}
              </div>`;
          return `
            <div id="call-screen" class="cu-screen${isDeskCall ? ' lc-desk' : ''}${vFull ? ' cu-vfull' : ''}" style="padding-top:${vFull ? '0' : 'var(--top-safe-pad)'};">
              ${isDeskCall ? deskHeader : vFull ? vFullHeader : `
              <div id="call-header" class="cu-top cu-top2">
                <div class="cu-top-row">
                  <button onclick="if(!(window.CT&&CT.back&&CT.back()))minimizeCall()" title="Back" class="cu-glass">${IconBold('back', 'w-5 h-5')}</button>
                  <div id="call-display-name" class="cu-title-name">${escapeHtml(callDisplayName(meta))}</div>
                  ${isMeetingCall ? headRight : (isGroup && window.CT) ? `<button onclick="CT.people()" title="People on the call" aria-label="People on the call" class="cu-glass cu-ppl">${typeof membersOutlineIcon === 'function' ? String(membersOutlineIcon('')).replace('<svg', '<svg width="22" height="22" style="width:22px;height:22px"') : Icon('users','w-5 h-5')}<span class="cu-ppl-n">${peopleCount}</span></button>` : isGroup ? '' : callSwitchBtnHTML('cu-glass cu-switch')}
                </div>
                ${callStatusInMiddle() ? '' : `<div class="cu-status cu-status2">${statusHTML}</div>`}
              </div>`}
              ${callState.mediaError && isVideo ? (/denied/i.test(callState.mediaError) ? `<button type="button" class="cu-grant" onclick="grantCameraMicAccess('call')">Tap to grant camera/mic access</button>` : `<div class="cu-grant cu-grant-text">${escapeHtml(callState.mediaError)}</div>`) : ''}
              ${callAdminBarHTML()}
              <div class="cu-stage" id="call-stage-wrap">${callStageHTML()}</div>
              ${(!isMeetingCall && window.CT && /^(collab-|c\d{12,}-[0-9a-f]{8,}$)/.test(String(callState.convoId))) ? `<div id="ct-layer">${CT.layerHTML()}</div>` : ''}
              <div id="call-controls-bar" class="cu-bar">${callControlsHTML()}</div>
              ${isMeetingCall ? meetingOverlaysHTML() : `<div id="call-sheets-region">${callMoreSheetHTML()}</div>`}
            </div>`;
        }


        // =====================================================================
        // MEETINGS: standalone calls, not tied to a class or group chat. Create from the +,
        // share the link, and anyone signed in lands on a join screen. Reminders are sent by the database.
        // =====================================================================
        let meetingDraft = { kind: 'live', title: '', date: '', time: '', admins: [], search: '' };
        let meetingCreated = null;        // result of create_meeting, shown on the "ready" screen
        let meetingSubmitting = false;
        let pendingMeetingCode = null;    // code from an opened link / tapped meeting
        let pendingMeetingInfo = null;    // get_meeting_by_code result (null while loading)
        let pendingMeetingError = null;   // 'not_found' | 'offline' | null
        let meetingJoinPollTimer = null;
        let meetingJoinCamOn = true;
        let meetingJoinMicOn = true;
        let meetingJoinPreviewStream = null;
        function stopMeetingJoinPreview(){
          if (meetingJoinPreviewStream) {
            try { meetingJoinPreviewStream.getTracks().forEach(t => t.stop()); } catch (e) {}
            meetingJoinPreviewStream = null;
          }
        }
        async function syncMeetingJoinPreview(){
          const v = document.getElementById('mj-preview-video');
          if (!v || currentOverlayKind !== 'meetingJoin') { stopMeetingJoinPreview(); return; }
          if (!meetingJoinCamOn) { stopMeetingJoinPreview(); v.srcObject = null; return; }
          if (!meetingJoinPreviewStream) {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
            try {
              const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
              if (!meetingJoinCamOn || currentOverlayKind !== 'meetingJoin') { st.getTracks().forEach(t => t.stop()); return; }
              meetingJoinPreviewStream = st;
            } catch (e) { return; }
          }
          const cur = document.getElementById('mj-preview-video');
          if (cur && cur.srcObject !== meetingJoinPreviewStream) { cur.srcObject = meetingJoinPreviewStream; try { cur.play(); } catch (e) {} }
        }
        function toggleMeetingJoinMic(){
          meetingJoinMicOn = !meetingJoinMicOn;
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
        }
        function toggleMeetingJoinCamera(){
          meetingJoinCamOn = !meetingJoinCamOn;
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
        }
        let meetingJoinStep = 'info';     // 'info' | 'camera' (asks how to join before entering)
        let myUpcomingMeetings = null;    // list_my_meetings result for the "+" menu (null = loading)
        let activeMeeting = null;         // the meeting currently on the call screen
        let meetingEndTimer = null;

        function isMeetingConvo(id){
          return typeof id === 'string' && id.indexOf('meeting:') === 0;
        }

        // Converts the database's meeting JSON into the flat shape used by the screens below.
        // Meetings last duration_min (60) minutes from their start; "state" is worked out here.
        function normalizeMeeting(j){
          if (!j || !j.code) return null;
          const startMs = new Date(j.startsAt).getTime();
          const endMs = startMs + (Number(j.durationMin) || 60) * 60000;
          const now = Date.now();
          let state;
          if (j.status === 'ended' || now >= endMs) state = 'ended';
          else if (j.status === 'live' || now >= startMs - 5 * 60000) state = 'live';   // joinable 5 min before a scheduled start
          else state = 'upcoming';
          const role = j.myRole || null;
          return {
            id: j.id, code: j.code, title: j.title, kind: j.kind,
            starts_at: j.startsAt, ends_at: new Date(endMs).toISOString(), state,
            host_id: j.hostId, host_name: j.hostName || j.hostUsername || null,
            is_host: role === 'host', is_admin: role === 'host' || role === 'admin',
            admin_ids: (j.admins || []).map(a => a.id),
            reminded: !!j.remind,
          };
        }

        function buildMeetingLink(code){
          return window.location.origin + window.location.pathname + '?meeting=' + encodeURIComponent(code);
        }

        // Live countdown shown on the "Your meetings" cards instead of the date
        function meetingCountdownText(iso){
          const t = new Date(iso).getTime();
          if (!isFinite(t)) return meetingWhenText(iso);
          let s = Math.floor((t - Date.now()) / 1000);
          if (s <= 0) return 'Starting now';
          const d = Math.floor(s / 86400); s -= d * 86400;
          const h = Math.floor(s / 3600); s -= h * 3600;
          const m = Math.floor(s / 60); s -= m * 60;
          const p = n => String(n).padStart(2, '0');
          return 'Starts in ' + (d ? d + 'd ' : '') + p(h) + ':' + p(m) + ':' + p(s);
        }
        let meetingCountdownTimer = null;
        function startMeetingCountdownTicker(){
          if (meetingCountdownTimer) return;
          meetingCountdownTimer = setInterval(() => {
            const els = document.querySelectorAll('[data-meeting-countdown]');
            if (!els.length) { clearInterval(meetingCountdownTimer); meetingCountdownTimer = null; return; }
            els.forEach(el => { el.textContent = meetingCountdownText(el.getAttribute('data-meeting-countdown')); });
          }, 1000);
        }

        function meetingWhenText(iso){
          const d = new Date(iso);
          if (isNaN(d)) return '';
          const now = new Date();
          const sameDay = d.toDateString() === now.toDateString();
          const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
          const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          if (sameDay) return 'Today at ' + time;
          if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow at ' + time;
          return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }) + ' at ' + time;
        }

        function meetingLocalDateParts(iso){
          const d = new Date(iso);
          const p = n => String(n).padStart(2, '0');
          return { date: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), time: p(d.getHours()) + ':' + p(d.getMinutes()) };
        }

        // ---- Step 1: "+" -> Post or Meeting ----
        // "New meeting" goes back to the Meetings page when it was opened from there,
        // otherwise (opened from the inbox menu) back to the page you were on.
        let meetingKindFromMeetings = false;
        // true when Live / Scheduled was picked straight from the inbox "Meetings" tab
        let meetingInline = false;
        function meetingKindBack(){
          if (meetingKindFromMeetings) openCreateMenu(); else closeOverlay();
        }
        // Back to the inbox Meetings tab (it no longer has its own page)
        function openCreateMenu(){
          meetingKindFromMeetings = false;
          meetingInline = false;
          if (currentOverlayKind) closeOverlay();
          inboxFilter = 'general';
          inboxViewFilter = 'all';
          if (typeof renderInboxTab === 'function') renderInboxTab();
        }
        // Back from the New / Schedule meeting form
        function meetingNewBack(){
          if (meetingDraft && meetingDraft.postToConvo) { const id = meetingDraft.postToConvo; meetingDraft.postToConvo = null; closeOverlay(); try { openConversation(id); } catch (e) {} return; }
          if (meetingInline) { meetingInline = false; closeOverlay(); if (typeof renderInboxTab === 'function') renderInboxTab(); }
          else openOverlay('meetingKind');
        }
        function pickInlineMeeting(kind){
          meetingKindFromMeetings = false;
          meetingInline = true;
          chooseMeetingKind(kind);
        }

        // Header + cards share the look of the "New collaboration" screen
        function meetingScreenHeader(title, backAction){
          return `
            <div class="px-5 pb-3 border-b border-gray-100 flex-shrink-0" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center gap-3">
                <button onclick="${backAction}" class="flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="flex-1 min-w-0 font-semibold text-lg font-display truncate grad-text">${title}</div>
              </div>
            </div>`;
        }

        function meetingChoiceCard(onclick, title, desc, detail){
          return `
            <button onclick="${onclick}" class="collab-type-card w-full text-left rounded-2xl border border-gray-200 bg-white p-4 mb-3 block" style="box-shadow:0 1px 3px rgba(0,0,0,0.04);">
              <div class="font-display font-semibold text-[17px] text-gray-900">${title}</div>
              <div class="text-sm text-gray-500 mt-0.5 leading-snug">${desc}</div>
              ${detail ? `<p class="text-xs text-gray-400 mt-2 leading-relaxed">${detail}</p>` : ''}
            </button>`;
        }

        function meetingsListHTML(){
          const upcoming = (myUpcomingMeetings || []);
          if (upcoming.length) setTimeout(startMeetingCountdownTicker, 0);
          return `
              ${upcoming.length ? `
                <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-6 mb-2">Your meetings</div>
                ${upcoming.map(m => `
                  <div class="w-full rounded-2xl border border-gray-200 bg-white mb-3 overflow-hidden" style="box-shadow:0 1px 3px rgba(0,0,0,0.04);">
                    <button onclick="openMeetingByCode('${escapeHtml(m.code)}')" class="w-full p-4 text-left">
                      <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(m.title)}</div>
                      <div class="text-xs text-gray-400"><span data-meeting-countdown="${escapeHtml(m.starts_at)}" style="font-variant-numeric:tabular-nums;">${escapeHtml(meetingCountdownText(m.starts_at))}</span>${m.is_host ? '' : (m.is_admin ? ' · Admin' : ' · Reminder on')}</div>
                    </button>
                    <div class="flex border-t border-gray-100">
                      <button onclick="copyMeetingLink('${escapeHtml(m.code)}')" class="flex-1 py-2.5 text-xs font-semibold" style="color:${NAVY};">Copy link</button>
                      <button onclick="shareMeetingLink('${escapeHtml(m.code)}', '${escapeHtml(m.title).replace(/'/g, '&#39;')}')" class="flex-1 py-2.5 text-xs font-semibold border-l border-gray-100" style="color:${NAVY};">Share</button>
                    </div>
                    ${m.is_admin ? `<button onclick="confirmEndMeetingFromList('${escapeHtml(m.code)}')" class="w-full py-2.5 text-xs font-semibold border-t border-gray-100" style="color:#ef4444;">${m.state === 'live' ? 'End meeting' : 'Cancel meeting'}</button>` : ''}
                  </div>`).join('')}` : ''}
`;
        }

        // Inbox "Meetings" tab: start a meeting, join with a code, your upcoming meetings, schedule
        function meetingMonthDay(iso){
          const d = new Date(iso);
          if (!isFinite(d.getTime())) return { day: '', mon: '' };
          return { day: String(d.getDate()), mon: d.toLocaleString(undefined, { month: 'short' }).toUpperCase() };
        }
        function meetingCodeFromTyped(v){
          v = String(v || '').trim();
          if (!v) return '';
          const q = /[?&]meeting=([^&#\s]+)/i.exec(v);
          if (q) return decodeURIComponent(q[1]);
          const seg = v.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();
          return seg || '';
        }
        function joinMeetingFromTypedCode(){
          const el = document.getElementById('meetings-code-input');
          const code = meetingCodeFromTyped(el ? el.value : '');
          if (!code) { if (el) el.focus(); return; }
          openMeetingByCode(code);
        }
        function meetingsHomeCardsHTML(){
          const upcoming = (myUpcomingMeetings || []);
          if (upcoming.length) setTimeout(startMeetingCountdownTicker, 0);
          if (!upcoming.length) return `<div class="mh-empty"><b>Nothing scheduled</b>Meetings you schedule or ask to be reminded about show up here.<br><button onclick="pickInlineMeeting('scheduled')" class="mh-empty-btn filter-pill on">Schedule one</button></div>`;
          return `<div class="mh-tl">` + upcoming.map(m => {
            const dp = meetingMonthDay(m.starts_at);
            const _d = new Date(m.starts_at);
            const _ok = isFinite(_d.getTime());
            const tmMain = m.state === 'live' ? 'Now' : (_ok ? _d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(AM|PM)$/i, '') : dp.day);
            const tmSub = m.state === 'live' ? 'Live' : (_ok ? (/PM/i.test(_d.toLocaleTimeString(undefined, { hour: 'numeric', hour12: true })) ? 'PM' : 'AM') : dp.mon);
            const act = (m.is_admin || m.state === 'live') ? (m.state === 'live' ? 'Join' : 'Start') : 'Details';
            const sub = `<span data-meeting-countdown="${escapeHtml(m.starts_at)}" style="font-variant-numeric:tabular-nums;">${escapeHtml(meetingCountdownText(m.starts_at))}</span>${m.is_host ? '' : (m.is_admin ? ' \u00b7 Admin' : ' \u00b7 Reminder on')}`;
            return `
              <div class="mh-card${m.state === 'live' ? ' live' : ''}">
                <span class="mh-date"><b>${tmMain}</b><small>${tmSub}</small></span>
                <button onclick="openMeetingByCode('${escapeHtml(m.code)}')" class="mh-main">
                  <span class="mh-info"><b>${escapeHtml(m.title)}</b><small>${sub}</small></span>
                  <span class="mh-act filter-pill">${act}</span>
                </button>
                <div class="mh-links">
                  <button onclick="copyMeetingLink('${escapeHtml(m.code)}')">${Icon('copy', 'w-4 h-4')}<span>Copy link</span></button>
                  <button onclick="shareMeetingLink('${escapeHtml(m.code)}', '${escapeHtml(m.title).replace(/'/g, '&#39;')}')">${Icon('share', 'w-4 h-4')}<span>Share</span></button>
                  ${m.is_admin ? `<button class="red" onclick="confirmEndMeetingFromList('${escapeHtml(m.code)}')">${Icon('phoneHangup', 'w-4 h-4')}<span>${m.state === 'live' ? 'End' : 'Cancel'}</span></button>` : ''}
                </div>
              </div>`;
          }).join('') + `</div>`;
        }
        // "Invite link": copy the link of a meeting you host, or start one so you get a link to share
        function meetingsInviteLink(){
          const mine = (myUpcomingMeetings || []).find(m => m.is_host);
          if (mine) { copyMeetingLink(mine.code); return; }
          pickInlineMeeting('live');
        }
        function inlineMeetingsHTML(){
          return `
            <div class="meetings-fill mh-wrap">
              <div class="mh-code">
                <input id="meetings-code-input" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Enter a meeting code or link" onkeydown="if(event.key==='Enter'){event.preventDefault();joinMeetingFromTypedCode();}">
                <button onclick="joinMeetingFromTypedCode()" class="mh-join">Join</button>
              </div>
              <div class="mh-acts">
                <button onclick="pickInlineMeeting('live')" class="mh-tile">${Icon('video', 'w-6 h-6')}<span>New meeting</span></button>
                <button onclick="pickInlineMeeting('scheduled')" class="mh-tile">${Icon('calendar', 'w-6 h-6')}<span>Schedule</span></button>
                <button onclick="meetingsInviteLink()" class="mh-tile">${Icon('link', 'w-6 h-6')}<span>Invite link</span></button>
              </div>
              <div class="mh-label">Upcoming</div>
              <div id="meetings-home-cards">${meetingsHomeCardsHTML()}</div>
            </div>`;
        }

        function createMenuHTML(){
          const upcoming = (myUpcomingMeetings || []);
          if (upcoming.length) setTimeout(startMeetingCountdownTicker, 0);
          return `
            <div class="flex-1 overflow-y-auto">
            ${meetingScreenHeader('Create something', 'closeOverlay()')}
            <div class="px-5" style="padding-top:20px;padding-bottom:24px;">
              <div class="text-sm text-gray-500 mb-4">What would you like to create?</div>
              ${meetingChoiceCard("meetingKindFromMeetings=true;openOverlay('meetingKind')", 'Create a meeting', 'Start a live call or schedule one for later.', 'Share the link so anyone can join you.')}
              ${upcoming.length ? `
                <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-6 mb-2">Your meetings</div>
                ${upcoming.map(m => `
                  <div class="w-full rounded-2xl border border-gray-200 bg-white mb-3 overflow-hidden" style="box-shadow:0 1px 3px rgba(0,0,0,0.04);">
                    <button onclick="openMeetingByCode('${escapeHtml(m.code)}')" class="w-full p-4 text-left">
                      <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(m.title)}</div>
                      <div class="text-xs text-gray-400"><span data-meeting-countdown="${escapeHtml(m.starts_at)}" style="font-variant-numeric:tabular-nums;">${escapeHtml(meetingCountdownText(m.starts_at))}</span>${m.is_host ? '' : (m.is_admin ? ' · Admin' : ' · Reminder on')}</div>
                    </button>
                    <div class="flex border-t border-gray-100">
                      <button onclick="copyMeetingLink('${escapeHtml(m.code)}')" class="flex-1 py-2.5 text-xs font-semibold" style="color:${NAVY};">Copy link</button>
                      <button onclick="shareMeetingLink('${escapeHtml(m.code)}', '${escapeHtml(m.title).replace(/'/g, '&#39;')}')" class="flex-1 py-2.5 text-xs font-semibold border-l border-gray-100" style="color:${NAVY};">Share</button>
                    </div>
                    ${m.is_admin ? `<button onclick="confirmEndMeetingFromList('${escapeHtml(m.code)}')" class="w-full py-2.5 text-xs font-semibold border-t border-gray-100" style="color:#ef4444;">${m.state === 'live' ? 'End meeting' : 'Cancel meeting'}</button>` : ''}
                  </div>`).join('')}` : ''}
            </div>
            </div>`;
        }

        function confirmEndMeetingFromList(code){
          const m = (myUpcomingMeetings || []).find(x => x.code === code);
          if (!m) return;
          const live = m.state === 'live';
          openAppConfirmModal(live ? 'End this meeting?' : 'Cancel this meeting?', live ? 'Anyone in the call will be removed.' : 'It will no longer be available to join.', live ? 'End meeting' : 'Cancel meeting', async () => {
            const sb = getSupabaseClient();
            if (!sb) { openAppAlertModal("Couldn't reach the server. Check your connection and try again."); return; }
            try {
              const { error } = await sb.rpc('end_meeting', { p_meeting: m.id });
              if (error) throw error;
              myUpcomingMeetings = (myUpcomingMeetings || []).filter(x => x.code !== code);
              if (inboxFilter === 'meetings' && typeof rerenderInboxList === 'function') rerenderInboxList();
              loadMyUpcomingMeetings();
            } catch (e) {
              console.warn('end_meeting failed:', e);
              openAppAlertModal("Couldn't end the meeting. Please try again.");
            }
          }, 'phoneHangup', 'Back');
        }

        async function loadMyUpcomingMeetings(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data, error } = await sb.rpc('list_my_meetings');
            if (error || !Array.isArray(data)) return;
            // Meetings I host or administer, plus scheduled ones I asked to be reminded about
            myUpcomingMeetings = data.map(normalizeMeeting)
              .filter(m => m && m.state !== 'ended' && (m.is_admin || (m.kind === 'scheduled' && m.reminded)));
            if (inboxFilter === 'meetings' && typeof rerenderInboxList === 'function') rerenderInboxList();
          } catch (e) { /* the menu simply shows no list */ }
        }

        // ---- Step 2: Live or Scheduled ----
        function meetingKindHTML(){
          return `
            ${meetingScreenHeader('New meeting', 'meetingKindBack()')}
            <div class="flex-1 overflow-y-auto px-5" style="padding-top:20px;">
              <div class="text-sm text-gray-500 mb-4">What kind of meeting do you want to create?</div>
              ${meetingChoiceCard("chooseMeetingKind('live')", 'Live meeting', 'Start right now and share the link.', 'You join the call straight away. Anyone with the link can join you.')}
              ${meetingChoiceCard("chooseMeetingKind('scheduled')", 'Scheduled meeting', 'Pick a date and time.', 'People who open the link can ask for a reminder before it starts.')}
            </div>`;
        }

        function chooseMeetingKind(kind){
          meetingDraft = { kind, title: '', date: '', time: '', admins: [], search: '' };
          openOverlay('newMeeting');
        }

        // ---- Step 3: details + contributors (admins) ----
        function newMeetingHTML(){
          const scheduled = meetingDraft.kind === 'scheduled';
          ensureNewMeetingStyles();
          const iso = (() => { try { const p = parseTypedDateDDMMYYYY(meetingDraft.date || ''); return (p && p.iso) || ''; } catch (e) { return ''; } })();
          const d0 = new Date(), d1 = new Date(Date.now() + 86400000);
          const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
          const postTo = meetingDraft.postToConvo && convoMeta[meetingDraft.postToConvo];
          const dayChip = (label, d) => `<button type="button" class="nm-chip${iso === isoOf(d) ? ' on' : ''}" onclick="nmSetDate('${isoOf(d)}')">${label}</button>`;
          const timeChip = t => `<button type="button" class="nm-chip${meetingDraft.time === t ? ' on' : ''}" onclick="nmSetTime('${t}')">${nmTimeLabel(t)}</button>`;
          return `
            <div class="nm-page">
              <div class="nm-head" style="padding-top:var(--top-safe-pad);">
                <button type="button" onclick="meetingNewBack()" class="nm-back no-circ" aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4"/></svg></button>
                <div class="nm-title">${scheduled ? 'Schedule meeting' : 'Live meeting'}</div>
              </div>
              <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb"><button type="button" onclick="meetingNewBack()">${postTo ? escapeHtml(postTo.name || 'Messaging') : 'Messaging'}</button><i>|</i><b>${scheduled ? 'Schedule meeting' : 'Live meeting'}</b></div></div>
              <div class="nm-body no-scrollbar">
                ${postTo ? `<div class="nm-note">The link goes into ${escapeHtml(postTo.name || 'the collaboration')} once it is scheduled. Everyone there can ask for a reminder.</div>` : ''}
                <label class="nm-lbl" for="meeting-title-input">Title</label>
                <input type="text" id="meeting-title-input" maxlength="120" value="${escapeHtml(meetingDraft.title)}" oninput="meetingDraft.title=this.value" placeholder="e.g. Physics revision session" class="nm-field">
                ${scheduled ? `
                  <div class="nm-lbl">Date</div>
                  <div class="nm-chips">${dayChip('Today', d0)}${dayChip('Tomorrow', d1)}</div>
                  <input type="date" id="meeting-date-input" class="nm-field" min="${isoOf(d0)}" value="${iso}" onchange="nmSetDate(this.value, true)">
                  <div class="nm-lbl">Time</div>
                  <div class="nm-chips">${['09:00', '12:00', '16:00', '19:00'].map(timeChip).join('')}</div>
                  <input type="time" id="meeting-time-input" class="nm-field" value="${escapeHtml(meetingDraft.time)}" oninput="meetingDraft.time=this.value;nmPaintChips()">
                  <div class="nm-when" id="nm-when">${nmWhenText()}</div>` : ''}
                <div class="nm-sep"></div>
                <div class="nm-lbl" style="margin-top:0">Contributors <span>(optional)</span></div>
                <div class="nm-help">Contributors are admins of this meeting. They get a notification and can end it for everyone.</div>
                <div id="meeting-admin-chips" class="flex flex-wrap gap-x-2 gap-y-2 ${meetingDraft.admins.length ? 'mt-3 mb-3' : 'hidden'}">${meetingAdminChipsHTML()}</div>
                <div class="nm-search">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
                  <input type="text" id="meeting-admin-search" value="${escapeHtml(meetingDraft.search)}" oninput="onMeetingAdminSearch(this.value)" placeholder="Search people to add" class="bg-transparent">
                </div>
                <div id="meeting-admin-list" class="nm-list no-scrollbar">${meetingAdminListHTML()}</div>
              </div>
              <div class="nm-foot">
                <button id="meeting-submit-btn" onclick="submitNewMeeting()" class="nm-pb">${scheduled ? 'Schedule meeting' : 'Start meeting'}</button>
              </div>
            </div>`;
        }
        function nmTimeLabel(t){ const [h, m] = t.split(':').map(Number); const hh = ((h + 11) % 12) + 1; return hh + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
        function nmWhenText(){
          try {
            const p = parseTypedDateDDMMYYYY(meetingDraft.date || '');
            if (!p || !p.iso || !meetingDraft.time) return 'Pick a date and a time';
            const d = new Date(p.iso + 'T' + meetingDraft.time);
            if (isNaN(d)) return 'Pick a date and a time';
            return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + nmTimeLabel(meetingDraft.time);
          } catch (e) { return ''; }
        }
        function nmSetDate(iso, fromInput){
          if (!iso) return;
          const [y, m, d] = iso.split('-');
          meetingDraft.date = d + '/' + m + '/' + y;
          const inp = document.getElementById('meeting-date-input');
          if (inp && !fromInput) inp.value = iso;
          nmPaintChips();
        }
        function nmSetTime(t){
          meetingDraft.time = t;
          const inp = document.getElementById('meeting-time-input'); if (inp) inp.value = t;
          nmPaintChips();
        }
        function nmPaintChips(){
          let iso = ''; try { const p = parseTypedDateDDMMYYYY(meetingDraft.date || ''); iso = (p && p.iso) || ''; } catch (e) {}
          document.querySelectorAll('.nm-chip').forEach(b => {
            const a = b.getAttribute('onclick') || '';
            const m = a.match(/'([^']+)'/); if (!m) return;
            b.classList.toggle('on', a.indexOf('nmSetDate') === 0 ? m[1] === iso : m[1] === meetingDraft.time);
          });
          const w = document.getElementById('nm-when'); if (w) w.textContent = nmWhenText();
        }
        function ensureNewMeetingStyles(){
          if (document.getElementById('nm-styles')) return;
          const st = document.createElement('style'); st.id = 'nm-styles';
          st.textContent = `
            .nm-page{display:flex;flex-direction:column;height:100%;min-height:0;background:#fff;color:#111827;}
            body.dark-mode .nm-page{background:#121212;color:#f2f2f2;}
            .nm-head{display:flex;align-items:center;gap:14px;padding-left:18px;padding-right:18px;padding-bottom:12px;flex-shrink:0;}
            @media (min-width:1100px){ .nm-page .nm-head{display:none !important;} .nm-page > .ov-dcrumb-hdr{margin-bottom:6px !important;} }
            .nm-back{width:40px;height:40px;display:flex;align-items:center;justify-content:center;margin-left:-8px;color:inherit;background:none;}
            .nm-title{font-family:Gendy,Inter,sans-serif;font-size:24px;color:#1e90ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
            body.dark-mode .nm-title{color:#f2f2f2;}
            .nm-body{flex:1;min-height:0;overflow-y:auto;padding:6px 20px 24px;}
            .nm-note{font-size:13.5px;line-height:1.45;color:#4b5563;background:#f3f4f6;border-radius:16px;corner-shape:squircle;padding:12px 14px;margin-bottom:6px;}
            body.dark-mode .nm-note{background:#1e1e1e;color:#c4c4c8;}
            .nm-lbl{display:block;font-size:13.5px;font-weight:600;margin:18px 0 8px;color:inherit;}
            .nm-lbl span{font-weight:400;color:#9ca3af;}
            .nm-field{display:block;width:100%;height:50px;border-radius:16px;corner-shape:squircle;border:1px solid #e5e7eb !important;background:#f9fafb !important;padding:0 16px;font-size:15.5px;color:inherit;outline:none;box-shadow:none !important;-webkit-appearance:none;appearance:none;}
            .nm-field:focus{border-color:#1e90ff !important;}
            body.dark-mode .nm-field{background:#1e1e1e !important;border-color:#2f2f32 !important;color:#f2f2f2;color-scheme:dark;}
            body.dark-mode .nm-field:focus{border-color:#6b7280 !important;}
            .nm-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;}
            .nm-chip{height:36px;padding:0 14px;border-radius:12px;corner-shape:squircle;background:#f3f4f6;color:#374151;font-size:13.5px;font-weight:500;}
            .nm-chip.on{background:#1e90ff;color:#fff;}
            body.dark-mode .nm-chip{background:#1e1e1e;color:#d4d4d8;}
            body.dark-mode .nm-chip.on{background:#f2f2f2;color:#121212;}
            .nm-when{font-size:13px;color:#6b7280;margin-top:10px;}
            body.dark-mode .nm-when{color:#a1a1aa;}
            .nm-sep{height:1px;background:#eef0f3;margin:22px 0 18px;}
            body.dark-mode .nm-sep{background:#2a2a2a;}
            .nm-help{font-size:13px;line-height:1.45;color:#6b7280;margin-bottom:12px;}
            body.dark-mode .nm-help{color:#a1a1aa;}
            .nm-search{display:flex;align-items:center;gap:10px;height:48px;padding:0 14px;border-radius:16px;corner-shape:squircle;border:1px solid #e5e7eb;background:#f9fafb;color:#9ca3af;}
            body.dark-mode .nm-search{background:#1e1e1e;border-color:#2f2f32;}
            .nm-search input{flex:1;min-width:0;height:100%;border:0 !important;outline:none;box-shadow:none !important;background:transparent !important;font-size:15px;color:#111827;padding:0 !important;border-radius:0 !important;}
            body.dark-mode .nm-search input{color:#f2f2f2;}
            .nm-list{max-height:16rem;overflow-y:auto;margin-top:6px;}
            .nm-foot{flex-shrink:0;padding:10px 20px calc(env(safe-area-inset-bottom,0px) + 16px);}
            .nm-pb{width:100%;height:54px;border-radius:18px;corner-shape:squircle;background:#1e90ff;color:#fff;font-family:Gendy,Inter,sans-serif;font-size:19px;}
            body.dark-mode .nm-pb{background:#2f2f32;color:#f2f2f2;}
            .nm-pb:active{transform:scale(.985);}
            .nm-pchip{background:#f3f4f6;color:#111827;} body.dark-mode .nm-pchip{background:#1e1e1e;color:#f2f2f2;}
          `;
          document.head.appendChild(st);
        }

        function meetingAdminChipsHTML(){
          return meetingDraft.admins.map(a => `
            <span class="nm-pchip inline-flex items-center gap-2" style="height:36px;padding:0 10px 0 14px;border-radius:12px;corner-shape:squircle;font-size:13.5px;font-weight:500;">
              ${escapeHtml(a.name)}
              <button onclick="toggleMeetingAdmin('${escapeHtml(String(a.id))}')" class="flex items-center" title="Remove">${Icon('close', 'w-3.5 h-3.5')}</button>
            </span>`).join('');
        }

        function meetingAdminListHTML(){
          if (!(meetingDraft.search || '').trim().replace(/^@/, '')) return '';
          if (!discoverPeopleLoaded) return `<div class="text-center text-gray-400 text-sm py-6">Loading people...</div>`;
          const q = (meetingDraft.search || '').trim().toLowerCase().replace(/^@/, '');
          let list = discoverPeople.filter(p => (p.username || '').trim() || (p.name || '').trim());
          if (q) list = list.filter(p => (p.name || '').toLowerCase().includes(q) || (p.username || '').toLowerCase().includes(q));
          list = list.slice(0, 40);
          if (!list.length) return `<div class="text-center text-gray-400 text-sm py-6">No one found${q ? ` for "${escapeHtml(meetingDraft.search)}"` : ''}.</div>`;
          return list.map(p => {
            const on = meetingDraft.admins.some(a => a.id === p.id);
            const avatar = p.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(p.photo))}" class="w-full h-full object-cover">` : avFace(p.name || p.username, 'user', 'w-4 h-4');
            return `
              <button onclick="toggleMeetingAdmin('${escapeHtml(String(p.id))}')" class="w-full flex items-center gap-3 py-2.5 px-1 text-left">
                <span class="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 ${p.avatarBg || 'bg-blue-50'} text-[${NAVY}]">${avatar}</span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-semibold text-gray-800 truncate">${escapeHtml(p.name)}</span>
                  ${p.username ? `<span class="block text-xs text-gray-400 truncate">@${escapeHtml(p.username)}</span>` : ''}
                </span>
                <span class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style="${on ? `background:${ROYAL};border:2px solid ${ROYAL};` : 'border:2px solid #d1d5db;'}">${on ? '<svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</span>
              </button>`;
          }).join('');
        }

        let meetingPeopleWaitTimer = null;
        function waitForMeetingPeople(){
          if (meetingPeopleWaitTimer) clearInterval(meetingPeopleWaitTimer);
          let tries = 0;
          meetingPeopleWaitTimer = setInterval(() => {
            tries++;
            if (currentOverlayKind !== 'newMeeting' || tries > 30) { clearInterval(meetingPeopleWaitTimer); meetingPeopleWaitTimer = null; return; }
            if (discoverPeopleLoaded) {
              clearInterval(meetingPeopleWaitTimer); meetingPeopleWaitTimer = null;
              const list = document.getElementById('meeting-admin-list');
              if (list) list.innerHTML = meetingAdminListHTML();
            }
          }, 400);
        }

        function onMeetingAdminSearch(val){
          meetingDraft.search = val;
          const list = document.getElementById('meeting-admin-list');
          if (list) list.innerHTML = meetingAdminListHTML();
        }

        function toggleMeetingAdmin(id){
          const idx = meetingDraft.admins.findIndex(a => String(a.id) === String(id));
          if (idx >= 0) meetingDraft.admins.splice(idx, 1);
          else {
            const p = discoverPeople.find(x => String(x.id) === String(id));
            if (!p) return;
            if (meetingDraft.admins.length >= 20) { openAppAlertModal('You can add up to 20 contributors.'); return; }
            meetingDraft.admins.push({ id: p.id, name: p.name || p.username || 'Stittch member' });
          }
          const chips = document.getElementById('meeting-admin-chips');
          if (chips) { chips.innerHTML = meetingAdminChipsHTML(); chips.classList.toggle('hidden', !meetingDraft.admins.length); chips.classList.toggle('mb-5', !!meetingDraft.admins.length); chips.classList.toggle('mt-3', !!meetingDraft.admins.length); }
          const list = document.getElementById('meeting-admin-list');
          if (list) list.innerHTML = meetingAdminListHTML();
        }

        async function submitNewMeeting(){
          if (meetingSubmitting) return;
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("Couldn't create the meeting right now. Check your connection and try again."); return; }
          const title = (meetingDraft.title || '').trim();
          if (!title) { openAppAlertModal('Please give the meeting a title.'); return; }
          let startsAtIso = null;
          if (meetingDraft.kind === 'scheduled') {
            if (!meetingDraft.date || !meetingDraft.time) { openAppAlertModal('Please choose the date and time.'); return; }
            const parsed = parseTypedDateDDMMYYYY(meetingDraft.date);
            if (parsed.error || !parsed.iso) { openAppAlertModal(parsed.error || 'Please enter the date as DD/MM/YYYY.'); return; }
            const when = new Date(parsed.iso + 'T' + meetingDraft.time);
            if (isNaN(when)) { openAppAlertModal('That date or time is not valid.'); return; }
            if (when.getTime() < Date.now() - 60000) { openAppAlertModal('Please pick a time in the future.'); return; }
            startsAtIso = when.toISOString();
          }
          meetingSubmitting = true;
          const btn = document.getElementById('meeting-submit-btn');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; }
          try {
            const { data, error } = await sb.rpc('create_meeting', {
              p_title: title,
              p_description: null,
              p_kind: meetingDraft.kind,
              p_starts_at: startsAtIso,
              p_duration_min: 60,
              p_admin_ids: meetingDraft.admins.map(a => a.id),
            });
            const created = error ? null : normalizeMeeting(data);
            if (!created) {
              console.warn('create_meeting failed:', error || data);
              if (error && /start_must_be_in_future/.test(error.message || '')) openAppAlertModal('Please pick a time in the future.');
              else openAppAlertModal("Couldn't create the meeting. Please try again.");
              return;
            }
            meetingCreated = { code: created.code, title: created.title, kind: created.kind, starts_at: created.starts_at, ends_at: created.ends_at };
            // Contributors are notified (in-app + push) by the database inside create_meeting.
            if (created.kind === 'live') {
              // Ask camera on/off before entering: same pre-join screen everyone else gets
              pendingMeetingCode = created.code;
              pendingMeetingInfo = Object.assign({ status: 'ok', is_host: true, is_admin: true }, created);
              pendingMeetingError = null;
              meetingJoinStep = 'info';
              meetingJoinCamOn = true;
              meetingJoinMicOn = true;
              openOverlay('meetingJoin');
              pushInAppNotification('Meeting link ready', 'Tap the link button on the call screen to share it.');
            } else {
              ensureNotificationPermission();
              openOverlay('meetingCreated');
            }
          } catch (e) {
            console.warn('create_meeting threw:', e);
            openAppAlertModal("Couldn't create the meeting. Please try again.");
          } finally {
            meetingSubmitting = false;
            const b = document.getElementById('meeting-submit-btn');
            if (b) { b.disabled = false; b.style.opacity = ''; }
          }
        }

        // ---- Step 4 (scheduled): "ready" screen with the link ----
        function meetingCreatedHTML(){
          const m = meetingCreated;
          if (!m) return '';
          const link = buildMeetingLink(m.code);
          return `
            <div class="mj-screen" style="padding-top:var(--top-safe-pad);">
              <div class="mj-top">
                <button onclick="meetingDoneNav()" title="Back" class="cu-glass">${IconBold('back','w-5 h-5')}</button>
                <div class="mj-topt">Meeting ready</div>
                <div style="width:42px;flex-shrink:0;"></div>
              </div>
              <div class="mj-center">
                <div class="mj-title" style="font-size:24px;">${escapeHtml(m.title)}</div>
                <div class="mj-sub">${escapeHtml(meetingWhenText(m.starts_at))}</div>
                <div class="mj-sub" style="margin-top:6px;">Anyone with the link can join. We will remind you shortly before it starts.</div>
              </div>
              <div class="mj-panel">
                <div class="mj-label">Share this link with people you want in</div>
                <button onclick="copyMeetingLink('${escapeHtml(m.code)}')" class="mj-link"><span>${escapeHtml(link.replace(/^https?:\/\//, ''))}</span>${Icon('copy','w-5 h-5')}</button>
                <button onclick="shareMeetingLink('${escapeHtml(m.code)}')" class="mj-share">${Icon('share','w-4 h-4')}<span>Share invite link</span></button>
                ${meetingDraft && meetingDraft.postToConvo ? `<button onclick="meetingSendToGroup('${escapeHtml(m.code)}')" class="mj-share">${Icon('send','w-4 h-4')}<span>Send to group chat</span></button>` : ''}
                <button onclick="meetingDoneNav()" class="mj-out">Done</button>
              </div>
            </div>`;
        }

        function addMeetingToCalendar(){
          const m = meetingCreated || pendingMeetingInfo;
          if (!m || !m.starts_at) return;
          const start = new Date(m.starts_at);
          if (isNaN(start.getTime())) return;
          const end = new Date(start.getTime() + 60 * 60 * 1000);
          const f = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
          const link = buildMeetingLink(m.code);
          const title = m.title || 'Meeting';
          const details = 'Join on Stittch: ' + link;
          const enc = encodeURIComponent;
          const ua = navigator.userAgent || '';
          const isAndroid = /Android/i.test(ua);
          const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
          const gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + enc(title)
            + '&dates=' + f(start) + '/' + f(end) + '&details=' + enc(details) + '&location=' + enc(link);

          if (isAndroid) {
            // Opens the phone's own calendar on a pre-filled new event (nothing is downloaded);
            // falls back to Google Calendar if no calendar app answers.
            window.location.href = 'intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.dir/event;'
              + 'S.title=' + enc(title) + ';S.description=' + enc(details) + ';S.eventLocation=' + enc(link) + ';'
              + 'l.beginTime=' + start.getTime() + ';l.endTime=' + end.getTime() + ';'
              + 'S.browser_fallback_url=' + enc(gcal) + ';end';
            return;
          }
          if (isIOS) {
            // Safari shows the native "Add to Calendar" sheet for a calendar file opened in the page
            const esc = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
            const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Stittch//Meetings//EN','BEGIN:VEVENT',
              'UID:' + (m.code || Date.now()) + '@stitch','DTSTAMP:' + f(new Date()),'DTSTART:' + f(start),'DTEND:' + f(end),
              'SUMMARY:' + esc(title),'DESCRIPTION:' + esc(details),'URL:' + link,
              'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:Meeting starting soon','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
            window.location.href = 'data:text/calendar;charset=utf-8,' + enc(ics);
            return;
          }
          window.open(gcal, '_blank', 'noopener');
        }

        function copyMeetingLink(code){
          const link = buildMeetingLink(code);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            (function(b){ return navigator.clipboard.writeText(link).then(() => stitchCopiedOr(b, () => pushInAppNotification('Link copied', 'Meeting link copied to your clipboard.'))); })(window.stitchEventBtn && stitchEventBtn()).catch(() => openAppAlertModal(link));
          } else {
            openAppAlertModal(link);
          }
        }

        function meetingShareName(code, title){
          if (title) return title;
          if (meetingCreated && meetingCreated.code === code && meetingCreated.title) return meetingCreated.title;
          const up = (typeof myUpcomingMeetings !== 'undefined' && myUpcomingMeetings || []).find(x => x.code === code);
          if (up && up.title) return up.title;
          if (activeMeeting && activeMeeting.code === code && activeMeeting.title) return activeMeeting.title;
          return 'a meeting';
        }

        function meetingShareText(code, title){
          return `Join "${meetingShareName(code, title)}" on Stittch: ${buildMeetingLink(code)}`;
        }

        // Native OS share sheet (used in-call, and by the "Share" option in the sheet below)
        function shareMeetingNative(code, title){
          const link = buildMeetingLink(code);
          const name = meetingShareName(code, title);
          if (navigator.share) {
            navigator.share({ title: name, text: `Join "${name}" on Stittch`, url: link }).catch(() => {});
          } else {
            copyMeetingLink(code);
          }
        }

        // ---- Share a meeting: in-app people picker + external options ----
        let meetingShareSelected = new Set();
        let meetingShareCode = '';
        let meetingShareTitle = '';

        function shareMeetingLink(code, title){
          meetingShareSelected = new Set();
          meetingShareCode = code;
          meetingShareTitle = meetingShareName(code, title);
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (!ov) { shareMeetingNative(code, title); return; }
          shareSheetReturnHTML = (!ov.classList.contains('hidden')) ? ov.innerHTML : null;
          ov.classList.remove('hidden');
          ov.style.top = OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.style.background = 'rgba(8,15,28,0.55)';
          ov.innerHTML = meetingShareSheetHTML();
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeShareSheet(fromPopState));
        }

        function meetingShareSheetHTML(){
          const contacts = shareContactsList();
          const code = escapeHtml(meetingShareCode);
          return `
            <div class="w-full h-full flex flex-col justify-end" onclick="if (event.target === this) closeShareSheet();">
              <div class="w-full bg-white flex flex-col share-sheet-panel" style="max-height:82vh;border-radius:22px 22px 0 0;overflow:hidden;" onclick="event.stopPropagation();">
                <div class="flex justify-center pt-2.5 pb-1 flex-shrink-0"><div class="w-9 h-1.5 rounded-full bg-gray-300"></div></div>
                <div class="flex-shrink-0 w-full">
                  <div class="max-w-2xl mx-auto px-5 pb-3 flex items-center justify-between">
                    <div class="mshare-title truncate">Share meeting</div>
                    <button onclick="closeShareSheet()" style="color:${ROYAL};">${IconBold('close','w-5 h-5')}</button>
                  </div>
                  <div class="max-w-2xl mx-auto px-5 pb-4">
                    <div class="relative">
                      <div class="text-gray-400" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);">${Icon('search','w-4 h-4')}</div>
                      <input id="meeting-share-search" oninput="filterMeetingShareContacts()" placeholder="Search" class="w-full bg-gray-100 rounded-full text-sm" style="outline:none;padding:0.625rem 1rem 0.625rem 2.5rem;"/>
                    </div>
                  </div>
                </div>
                <div class="flex-1 overflow-y-hidden">
                  <div class="max-w-2xl mx-auto px-5">
                    <div id="meeting-share-grid" class="pill-bleed flex overflow-x-auto no-scrollbar" style="gap:16px;scroll-snap-type:x proximity;padding-top:2px;padding-bottom:8px;">
                      ${contacts.map(c => meetingShareContactCell(c)).join('')}
                    </div>
                    <div id="meeting-share-empty" class="${contacts.length ? 'hidden ' : ''}text-center text-sm text-gray-400 py-10">${contacts.length ? 'No matches' : 'No connections yet'}</div>
                  </div>
                </div>
                <div class="share-sheet-actions flex-shrink-0 w-full border-t border-gray-100" style="background:#fafafa;">
                  <div class="share-sheet-actions-row flex items-start no-scrollbar" style="gap:22px;padding:16px 20px calc(env(safe-area-inset-bottom, 12px) + 16px) 20px;overflow-x:auto;-webkit-overflow-scrolling:touch;">
                    <div id="meeting-share-action">${meetingShareActionHTML()}</div>
                    ${shareExternalOption('share','Share', `shareMeetingNativeFromSheet()`, '#1e90ff', '#fff')}
                    ${shareExternalOption('link','Copy link', `copyMeetingLinkFromSheet()`, '#eef0f4', NAVY)}
                    ${shareWhatsAppOption(`shareMeetingVia('whatsapp')`)}
                    ${shareMessagesOption(`shareMeetingVia('sms')`)}
                    ${shareOutlookOption(`shareMeetingVia('outlook')`)}
                  </div>
                </div>
              </div>
            </div>`;
        }

        function meetingShareContactCell(c){
          const selected = meetingShareSelected.has(c.id);
          return `
            <button id="meeting-share-cell-${c.id}" data-name="${escapeHtml(c.name.toLowerCase())}" onclick="toggleMeetingShareContact('${c.id}')" class="flex flex-col items-center gap-1.5 flex-shrink-0 text-center" style="width:72px;scroll-snap-align:start;">
              <div class="relative">
                <div class="w-14 h-14 ${c.avatarBg} rounded-full flex items-center justify-center text-gray-600 overflow-hidden" style="${selected ? `box-shadow:0 0 0 2.5px ${ROYAL};` : ''}">${avatarInnerHTML(c,'w-6 h-6')}</div>
                <div id="meeting-share-check-${c.id}" class="${selected ? '' : 'hidden'} absolute bottom-0 right-0 w-5 h-5 rounded-full flex items-center justify-center" style="background:${ROYAL};box-shadow:0 0 0 2px #fff;">${IconBold('check','w-3 h-3 text-white')}</div>
              </div>
              <div class="text-xs font-medium truncate w-full leading-tight">${escapeHtml(c.name)}</div>
            </button>`;
        }

        function toggleMeetingShareContact(id){
          if (meetingShareSelected.has(id)) meetingShareSelected.delete(id); else meetingShareSelected.add(id);
          const on = meetingShareSelected.has(id);
          const badge = document.getElementById('meeting-share-check-' + id);
          if (badge) {
            badge.classList.toggle('hidden', !on);
            const avatar = badge.previousElementSibling;
            if (avatar) avatar.style.boxShadow = on ? `0 0 0 2.5px ${ROYAL}` : '';
          }
          const action = document.getElementById('meeting-share-action');
          if (action) action.innerHTML = meetingShareActionHTML();
        }

        function meetingShareActionHTML(){
          const count = meetingShareSelected.size;
          if (!count) return '';
          return `
            <div class="flex flex-col items-center gap-1 flex-shrink-0" style="width:56px;">
              <button onclick="sendMeetingToSelectedContacts()" title="Send" class="rounded-full flex items-center justify-center flex-shrink-0 relative" style="width:38px;height:38px;background:rgba(30,144,255,.72);color:#fff;">
                ${Icon('send','w-4 h-4')}
                <span class="absolute bg-white text-[10px] font-bold rounded-full flex items-center justify-center" style="top:-3px;right:-3px;width:17px;height:17px;color:${ROYAL};box-shadow:0 0 0 1.5px ${ROYAL};">${count}</span>
              </button>
              <div class="text-[11px] text-gray-600 font-medium text-center leading-tight">Send</div>
            </div>`;
        }

        function filterMeetingShareContacts(){
          const input = document.getElementById('meeting-share-search');
          const q = input ? input.value.trim().toLowerCase() : '';
          const grid = document.getElementById('meeting-share-grid');
          const empty = document.getElementById('meeting-share-empty');
          if (!grid) return;
          let visible = 0;
          Array.from(grid.children).forEach(cell => {
            const match = !q || cell.dataset.name.includes(q);
            cell.classList.toggle('hidden', !match);
            if (match) visible++;
          });
          if (empty) { empty.textContent = 'No matches'; empty.classList.toggle('hidden', visible !== 0 || !grid.children.length); }
        }

        function sendMeetingToSelectedContacts(){
          if (!meetingShareSelected.size) return;
          const text = meetingShareText(meetingShareCode, meetingShareTitle);
          const ids = Array.from(meetingShareSelected);
          ids.forEach(id => deliverSharedMessage(id, text, { previewText: `Shared a meeting: "${meetingShareTitle}"` }));
          closeShareSheet();
          openAppAlertModal(ids.length === 1 ? 'Sent' : `Sent to ${ids.length} people`);
        }

        function shareMeetingNativeFromSheet(){
          const code = meetingShareCode, title = meetingShareTitle;
          closeShareSheet();
          shareMeetingNative(code, title);
        }

        function copyMeetingLinkFromSheet(){
          const code = meetingShareCode;
          closeShareSheet();
          copyMeetingLink(code);
        }

        function shareMeetingVia(kind){
          const text = meetingShareText(meetingShareCode, meetingShareTitle);
          const subject = `Join "${meetingShareTitle}" on Stittch`;
          let url;
          if (kind === 'whatsapp') url = 'https://wa.me/?text=' + encodeURIComponent(text);
          else if (kind === 'sms') url = 'sms:?&body=' + encodeURIComponent(text);
          else if (kind === 'gmail') url = 'https://mail.google.com/mail/?view=cm&fs=1&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
          else url = 'https://outlook.live.com/mail/0/deeplink/compose?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
          closeShareSheet();
          if (kind === 'sms') window.location.href = url; else window.open(url, '_blank');
        }

        function shareActiveMeetingLink(){
          if (!activeMeeting) return;
          openCallShareSheet({ kind: 'meeting', link: buildMeetingLink(activeMeeting.code), title: meetingShareName(activeMeeting.code, activeMeeting.title) });
        }

        // ---- In-call share sheet: send a call/session link to your Stittch chats (or out of the app) ----
        // Mounted as its own layer above the call, so the live call / session underneath is never
        // torn down or re-rendered.
        let callShareState = { link: '', text: '', title: '', kind: 'meeting', selected: new Set() };

        function openCallShareSheet(opts){
          opts = opts || {};
          const kind = opts.kind === 'session' ? 'session' : 'meeting';
          const title = opts.title || (kind === 'session' ? 'Live session' : 'Meeting');
          callShareState = {
            link: opts.link || '',
            title,
            kind,
            text: kind === 'session'
              ? `Join the live session "${title}" on Stittch: ${opts.link}`
              : `Join "${title}" on Stittch: ${opts.link}`,
            selected: new Set(),
          };
          closeCallShareSheet(true);
          const layer = document.createElement('div');
          layer.id = 'call-share-layer';
          layer.style.cssText = 'position:fixed;inset:0;z-index:100000;';
          layer.innerHTML = callShareSheetHTML();
          document.body.appendChild(layer);
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeCallShareSheet(fromPopState));
        }

        function closeCallShareSheet(fromPopState){
          const layer = document.getElementById('call-share-layer');
          if (!layer) return;
          layer.remove();
          if (fromPopState !== true && typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }

        function callShareSheetHTML(){
          const contacts = shareContactsList();
          const label = callShareState.kind === 'session' ? 'Share session' : 'Share meeting';
          return `
            <div class="w-full h-full flex flex-col justify-end" style="background:rgba(8,15,28,0.55);" onclick="if (event.target === this) closeCallShareSheet();">
              <div class="w-full bg-white flex flex-col share-sheet-panel" style="max-height:82vh;border-radius:22px 22px 0 0;overflow:hidden;" onclick="event.stopPropagation();">
                <div class="flex justify-center pt-2.5 pb-1 flex-shrink-0"><div class="w-9 h-1.5 rounded-full bg-gray-300"></div></div>
                <div class="flex-shrink-0 w-full">
                  <div class="max-w-2xl mx-auto px-5 pb-3 flex items-center justify-between">
                    <div class="font-semibold text-lg font-display truncate" style="color:${NAVY};">${label}</div>
                    <button onclick="closeCallShareSheet()" style="color:${ROYAL};">${IconBold('close','w-5 h-5')}</button>
                  </div>
                  <div class="max-w-2xl mx-auto px-5 pb-4">
                    <div class="relative">
                      <div class="text-gray-400" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);">${Icon('search','w-4 h-4')}</div>
                      <input id="call-share-search" oninput="filterCallShareContacts()" placeholder="Search your chats" class="w-full bg-gray-100 rounded-full text-sm" style="outline:none;padding:0.625rem 1rem 0.625rem 2.5rem;"/>
                    </div>
                  </div>
                </div>
                <div class="flex-1 overflow-y-hidden">
                  <div class="max-w-2xl mx-auto px-5">
                    <div id="call-share-grid" class="pill-bleed flex overflow-x-auto no-scrollbar" style="gap:16px;scroll-snap-type:x proximity;padding-top:2px;padding-bottom:8px;">
                      ${contacts.map(c => callShareContactCell(c)).join('')}
                    </div>
                    <div id="call-share-empty" class="${contacts.length ? 'hidden ' : ''}text-center text-sm text-gray-400 py-10">${contacts.length ? 'No matches' : 'No chats yet'}</div>
                  </div>
                </div>
                <div class="share-sheet-actions flex-shrink-0 w-full border-t border-gray-100" style="background:#fafafa;">
                  <div class="share-sheet-actions-row flex items-start no-scrollbar" style="gap:22px;padding:16px 20px calc(env(safe-area-inset-bottom, 12px) + 16px) 20px;overflow-x:auto;-webkit-overflow-scrolling:touch;">
                    <div id="call-share-action">${callShareActionHTML()}</div>
                    ${shareExternalOption('share','Share', `callShareNative()`, '#1e90ff', '#fff')}
                    ${shareExternalOption('link','Copy link', `callShareCopy()`, '#eef0f4', NAVY)}
                    ${shareWhatsAppOption(`callShareVia('whatsapp')`)}
                    ${shareMessagesOption(`callShareVia('sms')`)}
                    ${shareOutlookOption(`callShareVia('outlook')`)}
                  </div>
                </div>
              </div>
            </div>`;
        }

        function callShareContactCell(c){
          const selected = callShareState.selected.has(c.id);
          return `
            <button id="call-share-cell-${c.id}" data-name="${escapeHtml(c.name.toLowerCase())}" onclick="toggleCallShareContact('${c.id}')" class="flex flex-col items-center gap-1.5 flex-shrink-0 text-center" style="width:72px;scroll-snap-align:start;">
              <div class="relative">
                <div class="w-14 h-14 ${c.avatarBg} rounded-full flex items-center justify-center text-gray-600 overflow-hidden" style="${selected ? `box-shadow:0 0 0 2.5px ${ROYAL};` : ''}">${avatarInnerHTML(c,'w-6 h-6')}</div>
                <div id="call-share-check-${c.id}" class="${selected ? '' : 'hidden'} absolute bottom-0 right-0 w-5 h-5 rounded-full flex items-center justify-center" style="background:${ROYAL};box-shadow:0 0 0 2px #fff;">${IconBold('check','w-3 h-3 text-white')}</div>
              </div>
              <div class="text-xs font-medium truncate w-full leading-tight">${escapeHtml(c.name)}</div>
            </button>`;
        }

        function toggleCallShareContact(id){
          const sel = callShareState.selected;
          if (sel.has(id)) sel.delete(id); else sel.add(id);
          const on = sel.has(id);
          const badge = document.getElementById('call-share-check-' + id);
          if (badge) {
            badge.classList.toggle('hidden', !on);
            const avatar = badge.previousElementSibling;
            if (avatar) avatar.style.boxShadow = on ? `0 0 0 2.5px ${ROYAL}` : '';
          }
          const action = document.getElementById('call-share-action');
          if (action) action.innerHTML = callShareActionHTML();
        }

        function callShareActionHTML(){
          const count = callShareState.selected.size;
          if (!count) return '';
          return `
            <div class="flex flex-col items-center gap-1 flex-shrink-0" style="width:56px;">
              <button onclick="sendCallShareToSelected()" title="Send" class="rounded-full flex items-center justify-center flex-shrink-0 relative" style="width:38px;height:38px;background:rgba(30,144,255,.72);color:#fff;">
                ${Icon('send','w-4 h-4')}
                <span class="absolute bg-white text-[10px] font-bold rounded-full flex items-center justify-center" style="top:-3px;right:-3px;width:17px;height:17px;color:${ROYAL};box-shadow:0 0 0 1.5px ${ROYAL};">${count}</span>
              </button>
              <div class="text-[11px] text-gray-600 font-medium text-center leading-tight">Send</div>
            </div>`;
        }

        function filterCallShareContacts(){
          const input = document.getElementById('call-share-search');
          const q = input ? input.value.trim().toLowerCase() : '';
          const grid = document.getElementById('call-share-grid');
          const empty = document.getElementById('call-share-empty');
          if (!grid) return;
          let visible = 0;
          Array.from(grid.children).forEach(cell => {
            const match = !q || cell.dataset.name.includes(q);
            cell.classList.toggle('hidden', !match);
            if (match) visible++;
          });
          if (empty) { empty.textContent = 'No matches'; empty.classList.toggle('hidden', visible !== 0 || !grid.children.length); }
        }

        function sendCallShareToSelected(){
          const st = callShareState;
          if (!st.selected.size) return;
          const ids = Array.from(st.selected);
          const preview = st.kind === 'session' ? `Shared a live session: "${st.title}"` : `Shared a meeting: "${st.title}"`;
          ids.forEach(id => deliverSharedMessage(id, st.text, { previewText: preview }));
          closeCallShareSheet();
          if (typeof pushInAppNotification === 'function') pushInAppNotification('Sent', ids.length === 1 ? 'Link sent to 1 chat.' : `Link sent to ${ids.length} chats.`);
        }

        function callShareNative(){
          const st = callShareState;
          closeCallShareSheet();
          if (navigator.share) {
            navigator.share({ title: st.title, text: `Join "${st.title}" on Stittch`, url: st.link }).catch(() => {});
          } else {
            copyTextToClipboardSimple(st.link);
          }
        }

        function copyTextToClipboardSimple(text){
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
          stitchCopiedOr(window.stitchEventBtn && stitchEventBtn(), () => { if (typeof pushInAppNotification === 'function') pushInAppNotification('Link copied', 'Link copied to your clipboard.'); });
        }

        function callShareCopy(){
          const link = callShareState.link;
          closeCallShareSheet();
          copyTextToClipboardSimple(link);
        }

        function callShareVia(kind){
          const st = callShareState;
          const subject = `Join "${st.title}" on Stittch`;
          let url;
          if (kind === 'whatsapp') url = 'https://wa.me/?text=' + encodeURIComponent(st.text);
          else if (kind === 'sms') url = 'sms:?&body=' + encodeURIComponent(st.text);
          else if (kind === 'gmail') url = 'https://mail.google.com/mail/?view=cm&fs=1&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(st.text);
          else url = 'https://outlook.live.com/mail/0/deeplink/compose?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(st.text);
          closeCallShareSheet();
          if (kind === 'sms') window.location.href = url; else window.open(url, '_blank');
        }

        // ---- Opening a meeting link / a tapped meeting ----
        // Runs at boot after sign-in. The code is also saved on first load so it survives a reload.
        try {
          const _mc = new URLSearchParams(window.location.search || '').get('meeting');
          if (_mc) localStorage.setItem('stitch-pending-meeting', JSON.stringify({ code: _mc, t: Date.now() }));
        } catch (e) { /* storage unavailable: the URL param alone still works */ }

        function checkPendingMeetingLink(){
          let code = null;
          try { code = new URLSearchParams(window.location.search || '').get('meeting'); } catch (e) { /* ignore */ }
          if (!code) {
            try {
              const saved = JSON.parse(localStorage.getItem('stitch-pending-meeting') || 'null');
              if (saved && saved.code && Date.now() - saved.t < 24 * 3600 * 1000) code = saved.code;
            } catch (e) { /* ignore */ }
          }
          try { localStorage.removeItem('stitch-pending-meeting'); } catch (e) { /* ignore */ }
          if (!code) return;
          if (window.location.search) history.replaceState(null, '', window.location.pathname);
          openMeetingByCode(code);
        }

        function openMeetingByCode(code){
          pendingMeetingCode = String(code || '').trim().toLowerCase();
          if (!pendingMeetingCode) return;
          pendingMeetingInfo = null;
          pendingMeetingError = null;
          meetingJoinStep = 'info';
          meetingJoinMicOn = true;
          openOverlay('meetingJoin');
          refreshPendingMeeting();
        }

        async function fetchMeetingByCode(code){
          const sb = getSupabaseClient();
          if (!sb) return { status: 'offline' };
          try {
            const { data, error } = await sb.rpc('get_meeting_by_code', { p_code: code });
            if (error) return { status: 'offline' };
            const m = normalizeMeeting(data);      // null data = no such meeting
            return m ? Object.assign({ status: 'ok' }, m) : { status: 'not_found' };
          } catch (e) { return { status: 'offline' }; }
        }

        async function refreshPendingMeeting(){
          const code = pendingMeetingCode;
          const res = await fetchMeetingByCode(code);
          if (code !== pendingMeetingCode) return;
          if (res.status === 'ok' && (res.state === 'ended' || res.state === 'cancelled') && currentOverlayKind === 'meetingJoin') {
            // An ended / cancelled meeting is just a pop-up notice, not a page of its own
            stopMeetingJoinPoll();
            closeOverlay();
            try { openAppAlertModal(res.state === 'ended' ? 'This meeting has ended.' : 'This meeting was cancelled.', res.title || ''); } catch (e) {}
            return;
          }
          if (res.status === 'ok') { pendingMeetingInfo = res; pendingMeetingError = null; }
          else { pendingMeetingInfo = null; pendingMeetingError = res.status === 'not_found' ? 'not_found' : 'offline'; }
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
          startMeetingJoinPoll();
        }

        // While the join screen is open for an upcoming meeting, re-check so the Join button appears on time.
        function startMeetingJoinPoll(){
          stopMeetingJoinPoll();
          if (!pendingMeetingInfo || pendingMeetingInfo.state !== 'upcoming') return;
          meetingJoinPollTimer = setInterval(() => {
            if (currentOverlayKind !== 'meetingJoin') { stopMeetingJoinPoll(); return; }
            refreshPendingMeeting();
          }, 30000);
        }
        function stopMeetingJoinPoll(){
          if (meetingJoinPollTimer) { clearInterval(meetingJoinPollTimer); meetingJoinPollTimer = null; }
        }

        function meetingJoinHTML(){
          const shell = inner => `<div class="flex-1 flex flex-col items-center justify-center px-8 text-center relative" style="padding-top:var(--top-safe-pad);"><button onclick="closeOverlay()" title="Back" class="absolute w-10 h-10 rounded-full flex items-center justify-center" style="top:calc(var(--top-safe-pad) + 12px);left:16px;background:rgba(127,127,127,0.14);">${IconBold('back','w-5 h-5')}</button>${inner}</div>`;
          const iconBubble = name => `<div class="w-16 h-16 rounded-full flex items-center justify-center mb-5" style="background:rgba(30,144,255,0.1);color:${NAVY};">${Icon(name, 'w-7 h-7')}</div>`;
          const closeBtn = label => '';
          const primary = (label, action) => `<button onclick="${action}" class="w-full max-w-xs font-semibold py-3 rounded-full text-white mb-3" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">${label}</button>`;

          if (pendingMeetingError === 'not_found') {
            return shell(`${iconBubble('link')}<div class="text-xl font-bold font-display mb-2">Meeting not found</div><div class="text-sm text-gray-500 mb-6 leading-relaxed">This link isn't valid. Ask the host to send it again.</div>${closeBtn('Close')}`);
          }
          if (pendingMeetingError === 'offline') {
            return shell(`${iconBubble('link')}<div class="text-xl font-bold font-display mb-2">Couldn't load the meeting</div><div class="text-sm text-gray-500 mb-6 leading-relaxed">Check your connection and try again.</div>${primary('Try again', 'openMeetingByCode(pendingMeetingCode)')}${closeBtn('Close')}`);
          }
          if (!pendingMeetingInfo) {
            return shell(`<div class="text-sm text-gray-400">Loading meeting...</div>`);
          }
          const m = pendingMeetingInfo;
          const isAdmin = !!(m.is_host || m.is_admin);
          const hostLine = m.host_name ? `Hosted by ${escapeHtml(m.host_name)}` : '';
          const head = `${iconBubble(m.kind === 'live' ? 'video' : 'calendar')}
            <div class="text-xl font-bold font-display mb-1 break-words max-w-full">${escapeHtml(m.title)}</div>
            ${hostLine ? `<div class="text-xs text-gray-400 mb-1">${hostLine}</div>` : ''}`;

          if (m.state === 'cancelled') {
            return shell(`${head}<div class="text-sm text-gray-500 mb-6 leading-relaxed">This meeting was cancelled.</div>${closeBtn('Close')}`);
          }
          if (m.state === 'ended') {
            return shell(`${head}<div class="text-sm text-gray-500 mb-6 leading-relaxed">This meeting has ended.</div>${closeBtn('Close')}`);
          }
          if (m.state === 'live' || isAdmin) {
            const label = m.state === 'live' ? 'Join meeting' : 'Start meeting now';
            const sub = m.state === 'live' ? '' : `Scheduled for ${escapeHtml(meetingWhenText(m.starts_at))}. As an admin you can open it early.`;
            const preview = `
              <div class="mj-preview">
                <video id="mj-preview-video" autoplay playsinline muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1);${meetingJoinCamOn ? '' : 'display:none;'}"></video>
                ${meetingJoinCamOn ? '' : `<div class="mj-off"><div class="mj-off-av">${myCallAvatarHTML('w-24 h-24')}</div><span>Camera is off</span></div>`}
                <span class="mj-you">You</span>
              </div>`;
            setTimeout(syncMeetingJoinPreview, 0);
            const tgl = (on, onclick, icon, offIcon, label) => `<button onclick="${onclick}" class="mj-tg ${on ? '' : 'off'}"><span class="mj-tg-b">${Icon(on ? icon : offIcon, 'w-6 h-6')}</span><small>${label}</small></button>`;
            return `<div class="mj-screen" style="padding-top:var(--top-safe-pad);">
              <div class="mj-top">
                <button onclick="closeOverlay()" title="Back" class="cu-glass">${IconBold('back','w-5 h-5')}</button>
                <div class="mj-topt">Join meeting</div>
                <div style="width:42px;flex-shrink:0;"></div>
              </div>
              <div class="mj-head">
                <div class="mj-title">${escapeHtml(m.title)}</div>
                ${hostLine ? `<div class="mj-sub">${hostLine}</div>` : ''}
                ${sub ? `<div class="mj-sub">${sub}</div>` : ''}
              </div>
              ${preview}
              <div class="mj-tgls">
                ${tgl(meetingJoinMicOn, 'toggleMeetingJoinMic()', 'mic', 'micOff', meetingJoinMicOn ? 'Mic on' : 'Mic off')}
                ${tgl(meetingJoinCamOn, 'toggleMeetingJoinCamera()', 'video', 'cameraOff', meetingJoinCamOn ? 'Camera on' : 'Camera off')}
              </div>
              <div class="mj-panel">
                <button onclick="joinPendingMeeting(meetingJoinCamOn)" class="mj-join">${label}</button>
              </div>
            </div>`;
          }
          // Upcoming, regular guest: ask whether to be reminded
          const reminded = !!m.reminded;
          return shell(`${head}
            <div class="text-sm text-gray-500 mb-6 leading-relaxed">Starts ${escapeHtml(meetingWhenText(m.starts_at))}.<br>${reminded ? "You'll get a reminder shortly before it begins." : 'Want us to remind you when it is about to start?'}</div>
            ${reminded
              ? `${primary('Done', 'closeOverlay()')}<button onclick="setPendingMeetingReminder(false)" class="text-sm font-semibold text-gray-400 mt-1">Turn reminder off</button>`
              : `${primary('Remind me', 'setPendingMeetingReminder(true)')}${closeBtn('No thanks')}`}`);
        }

        async function setPendingMeetingReminder(on){
          const m = pendingMeetingInfo;
          if (!m) return;
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("Couldn't save the reminder right now. Please try again."); return; }
          try {
            // The database sends the reminder (in-app + push) 10 minutes before the start.
            const { data, error } = await sb.rpc('set_meeting_reminder', { p_code: m.code, p_minutes_before: on ? 10 : null });
            if (error || !data) throw (error || new Error('reminder failed'));
          } catch (e) {
            console.warn('set_meeting_reminder failed:', e);
            openAppAlertModal("Couldn't save the reminder right now. Please try again.");
            return;
          }
          if (on) ensureNotificationPermission();
          m.reminded = !!on;
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
        }

        function setMeetingJoinStep(step){
          meetingJoinStep = step;
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
        }

        // camOn: true = join with the camera on, false = join with it off
        async function joinPendingMeeting(camOn){
          const info = pendingMeetingInfo;
          if (!info) return;
          stopMeetingJoinPreview();
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("Couldn't join the meeting right now. Check your connection and try again."); return; }
          try {
            // Adds me as a member, and opens a scheduled meeting early if an admin joins near the start.
            const { data, error } = await sb.rpc('join_meeting', { p_code: info.code });
            if (error) {
              if (/meeting_ended/.test(error.message || '')) {
                pendingMeetingInfo = Object.assign({}, info, { state: 'ended' });
                meetingJoinStep = 'info';
                const ov = document.getElementById('overlay');
                if (ov && currentOverlayKind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
                return;
              }
              throw error;
            }
            const m = normalizeMeeting(data);
            openMeetingCall(m ? Object.assign({ status: 'ok' }, m) : info, { camOff: camOn === false, micOff: meetingJoinMicOn === false });
          } catch (e) {
            console.warn('join_meeting failed:', e);
            openAppAlertModal("Couldn't join the meeting. Please try again.");
          }
        }

        // ---- Into the call screen ----
        function openMeetingCall(info, opts){
          if (callState.convoId && !isMeetingConvo(callState.convoId)) {
            openAppAlertModal('Finish your current call before joining a meeting.');
            return;
          }
          if (callState.convoId && isMeetingConvo(callState.convoId)) {
            if (activeMeeting && activeMeeting.code === info.code) { if (callMinimized) resumeCall(); return; }
            openAppAlertModal('You are already in a meeting. Leave it before joining another.');
            return;
          }
          const id = 'meeting:' + info.code;
          convoMeta[id] = { icon: 'users', avatarBg: 'bg-blue-50', name: info.title, username: '', preview: '', members: [], isMeeting: true, meetingCode: info.code };
          activeMeeting = {
            id: info.id,
            code: info.code,
            title: info.title,
            endsAt: new Date(info.ends_at).getTime(),
            isAdmin: !!(info.is_host || info.is_admin),
            isHost: !!info.is_host,
            // Used to check that a "mute everyone" signal really came from the host or an admin
            adminIds: [info.host_id].concat(info.admin_ids || []).filter(Boolean),
          };
          const adminLookupCode = info.code;
          fetchMeetingByCode(adminLookupCode).then(res => {
            if (res && res.status === 'ok' && activeMeeting && activeMeeting.code === adminLookupCode) {
              activeMeeting.adminIds = [res.host_id].concat(res.admin_ids || []).filter(Boolean);
            }
          });
          pendingMeetingCode = null; pendingMeetingInfo = null;
          stopMeetingJoinPoll();
          meetingChatSubscribe();
          startCall(id, 'video', true, opts);
        }

        // One hour hard stop -- never announced up front; the call simply wraps up.
        function scheduleMeetingAutoEnd(){
          if (meetingEndTimer) { clearTimeout(meetingEndTimer); meetingEndTimer = null; }
          if (!activeMeeting) return;
          const code = activeMeeting.code;
          const fire = () => {
            meetingEndTimer = null;
            if (!activeMeeting || activeMeeting.code !== code) return;
            pushBellNotification('Meeting ended', 'This meeting has wrapped up.');
            endCall();
          };
          const ms = activeMeeting.endsAt - Date.now();
          if (ms <= 0) { setTimeout(fire, 0); return; }
          meetingEndTimer = setTimeout(fire, Math.min(ms, 2147483000));
        }

        function meetingOnCallEnded(){
          meetingChatTeardown();
          if (meetingEndTimer) { clearTimeout(meetingEndTimer); meetingEndTimer = null; }
          const id = activeMeeting ? 'meeting:' + activeMeeting.code : null;
          if (id && convoMeta[id]) delete convoMeta[id];
          meetingSheet = ''; meetingFloatReactions = []; meetingFloatComments = []; meetingCommentFocused = false;
          cuUnmountCommentBar();
          activeMeeting = null;
        }

        // ---- In-meeting extras: reactions + messages, opened from the three-dots button ----
        let meetingSheet = '';              // '' | 'menu' | 'reactions' | 'comment'
        let meetingFloatReactions = [];
        let meetingFloatComments = [];
        const MEETING_REACTIONS = [
          { icon: 'clap', label: 'Clap', color: '#f59e0b' },
          { icon: 'thumbsUp', label: 'Like', color: '#2563eb' },
          { icon: 'heart', label: 'Love', color: '#dc2626' },
          { icon: 'laugh', label: 'Haha', color: '#f59e0b' },
          { icon: 'wow', label: 'Wow', color: '#7c3aed' },
          { icon: 'party', label: 'Celebrate', color: '#16a34a' },
        ];

        function meetingMyName(){
          return (typeof profileData !== 'undefined' && profileData && profileData.name) || 'Someone';
        }

        function meetingReactionsFloatHTML(){
          return meetingFloatReactions.map(r => `
            <span class="lecture-reaction-float cu-float flex items-center gap-1.5 rounded-full" style="padding:8px 12px 8px 8px;">
              <span class="flex items-center justify-center flex-shrink-0" style="font-size:26px;line-height:1;width:32px;height:32px;">${cuEmoji(r.icon)}</span>
              <span class="text-xs font-semibold truncate max-w-[130px]">${escapeHtml(r.name || '')}</span>
            </span>`).join('');
        }

        function meetingCommentsFloatHTML(){
          return meetingFloatComments.map(c => `
            <span class="lecture-reaction-float cu-float flex items-start gap-1.5 rounded-2xl" style="max-width:220px;padding:10px;animation-duration:6s;">
              <span class="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold" style="background:${NAVY};">${escapeHtml((c.name || '?').slice(0, 1).toUpperCase())}</span>
              <span class="min-w-0">
                <span class="block text-[11px] font-bold truncate">${escapeHtml(c.name || '')}</span>
                <span class="block text-xs break-words" style="opacity:.8;">${escapeHtml(c.text || '')}</span>
              </span>
            </span>`).join('');
        }

        function meetingSheetHTML(){
          if (!activeMeeting) return '';
          const backdrop = `<div class="cu-backdrop" onclick="closeMeetingSheet()"></div>`;
          if (meetingSheet === 'menu') {
            const row = (icon, label, action, red) => `
              <button onclick="${action}" class="cu-bsheet-row ${red ? 'red' : ''}">
                <span>${label}</span>
              </button>`;
            const tile = (icon, label, action) => `<button onclick="${action}" class="cu-tile2"><span>${label}</span></button>`;
            return `${backdrop}
              <div class="cu-bsheet">
                <div class="cu-bsheet-grab"></div>
                <button onclick="closeMeetingSheet();toggleCallHand()" class="cu-handpill ${callState.handRaised ? 'on' : ''}"><span>${callState.handRaised ? 'Lower hand' : 'Raise hand'}</span></button>
                <div class="cu-tilegrid cu-tilegrid4">
                  ${tile('laugh', 'Reactions', "setMeetingSheet('reactions')")}
                  ${tile('commentText', meetingChat.unread > 0 ? `Messages (${meetingChat.unread})` : 'Messages', "closeMeetingSheet();openMeetingChatPage()")}
                  ${activeMeeting.code ? tile('send', 'Invite link', `closeMeetingSheet();shareActiveMeetingLink()`) : ''}
                  ${activeMeeting.code ? tile('copy', 'Copy link', `closeMeetingSheet();copyMeetingLink('${escapeHtml(activeMeeting.code)}')`) : ''}
                </div>
                ${activeMeeting.isAdmin ? row('muteAll', callEveryoneMuted ? 'Unmute everyone' : 'Mute everyone', 'closeMeetingSheet();muteEveryoneInCall()') : ''}
                ${activeMeeting.isAdmin ? row('phoneHangup', 'End meeting for everyone', 'closeMeetingSheet();confirmEndMeetingForAll()', true) : ''}
              </div>`;
          }
          if (meetingSheet === 'reactions') {
            return `${backdrop}
              <div class="cu-bsheet">
                <div class="cu-bsheet-grab"></div>
                <div class="cu-emoji-row">
                  ${MEETING_REACTIONS.map(r => `<button onclick="sendMeetingReaction('${r.icon}')" title="${escapeHtml(r.label)}" class="cu-emoji-btn">${cuEmoji(r.icon)}</button>`).join('')}
                </div>
              </div>`;
          }
          return '';
        }

        // Floating reactions/messages + the sheets, drawn inside the call screen
        function meetingOverlaysHTML(){
          return `
            <div id="meeting-reactions-float" class="fixed flex flex-col items-end gap-1 z-20" style="bottom:calc(150px + env(safe-area-inset-bottom,0px));right:14px;pointer-events:none;">${meetingReactionsFloatHTML()}</div>
            <div id="meeting-comments-float" class="fixed flex flex-col items-start gap-1 z-20" style="bottom:calc(150px + env(safe-area-inset-bottom,0px));left:14px;pointer-events:none;max-width:220px;">${meetingCommentsFloatHTML()}</div>
            <div id="meeting-sheets-region">${meetingSheetHTML()}</div>`;
        }

        function updateMeetingSheet(){
          const el = document.getElementById('meeting-sheets-region');
          if (el) el.innerHTML = meetingSheetHTML();
          if (meetingSheet === 'comment') cuMountCommentBar({ inputId: 'meeting-comment-input', placeholder: 'Type a message...', onSend: 'sendMeetingComment()', onClose: 'closeMeetingSheet()' });
          else cuUnmountCommentBar();
        }
        function setMeetingSheet(name){ meetingSheet = name; updateMeetingSheet(); }
        function closeMeetingSheet(){ setMeetingSheet(''); }
        function toggleMeetingMenu(){ setMeetingSheet(meetingSheet === 'menu' ? '' : 'menu'); }

        // Keep the message box above the on-screen keyboard
        let meetingCommentFocused = false;
        function meetingCommentFocus(on){ meetingCommentFocused = on; syncMeetingCommentInset(); }
        function syncMeetingCommentInset(){
          return;
          const sheet = document.getElementById('meeting-comment-sheet');
          if (!sheet) return;
          if (!meetingCommentFocused) { sheet.style.bottom = 'calc(132px + env(safe-area-inset-bottom,0px))'; return; }
          const vv = window.visualViewport;
          const inset = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
          sheet.style.bottom = (inset + 10) + 'px';
        }

        function addMeetingFloatReaction(id, icon, name){
          const def = MEETING_REACTIONS.find(r => r.icon === icon);
          if (!def) return;
          meetingFloatReactions.push({ id, icon, name, color: def.color });
          if (meetingFloatReactions.length > 6) meetingFloatReactions.shift();
          const el = document.getElementById('meeting-reactions-float');
          if (el) el.innerHTML = meetingReactionsFloatHTML();
          setTimeout(() => {
            meetingFloatReactions = meetingFloatReactions.filter(r => r.id !== id);
            const el2 = document.getElementById('meeting-reactions-float');
            if (el2) el2.innerHTML = meetingReactionsFloatHTML();
          }, 2400);
        }

        function addMeetingFloatComment(id, text, name){
          meetingFloatComments.push({ id, text, name });
          if (meetingFloatComments.length > 4) meetingFloatComments.shift();
          const el = document.getElementById('meeting-comments-float');
          if (el) el.innerHTML = meetingCommentsFloatHTML();
          setTimeout(() => {
            meetingFloatComments = meetingFloatComments.filter(c => c.id !== id);
            const el2 = document.getElementById('meeting-comments-float');
            if (el2) el2.innerHTML = meetingCommentsFloatHTML();
          }, 6000);
        }

        function sendMeetingReaction(icon){
          if (!activeMeeting) return;
          const id = 'r' + Date.now() + Math.random().toString(36).slice(2);
          const name = meetingMyName();
          addMeetingFloatReaction(id, icon, name);
          sendCallSignal({ kind: 'meeting_reaction', id, icon, name });
          closeMeetingSheet();
        }

        function sendMeetingComment(){
          if (!activeMeeting) return;
          const input = document.getElementById('meeting-comment-input');
          const text = input ? input.value.trim().slice(0, 200) : '';
          if (!text) return;
          const id = 'c' + Date.now() + Math.random().toString(36).slice(2);
          const name = meetingMyName();
          addMeetingFloatComment(id, text, name);
          sendCallSignal({ kind: 'meeting_comment', id, text, name });
          meetingCommentFocused = false;
          closeMeetingSheet();
        }


        // ---- Call chat page: opens full-screen from the call's menu (meetings and space sessions) ----
        // Call chat messages are saved in Supabase and delivered live, including late joiners.
        // Same page for meetings and lectures. callChatCtx() says which one.
        const meetingChat = { open: false, meetingId: null, ctx: null, ready: null, messages: [], channel: null, myId: null, unread: 0, loading: false, sending: false, vvHandler: null };

        function callChatCtx(){
          if (typeof activeMeeting !== 'undefined' && activeMeeting) {
            return { table: 'meeting_messages', keyCol: 'meeting_id', key: activeMeeting.id, title: activeMeeting.title || '', heading: 'In-call chat', noun: 'meeting', extra: {}, join: null,
              float: (id, t, n) => addMeetingFloatComment(id, t, n) };
          }
          if (typeof liveLectureState !== 'undefined' && liveLectureState && liveLectureState.connected && liveLectureState.lectureId) {
            const classId = liveLectureState.classId, lid = String(liveLectureState.lectureId);
            const cls = lectureClassById(classId);
            return { table: 'lecture_messages', keyCol: 'lecture_id', key: lid, title: (cls && cls.name) || 'Live session', heading: 'In-call chat', noun: 'session', extra: { class_id: classId },
              join: async (sb) => { const r = await sb.rpc('join_lecture_chat', { p_class: classId, p_lecture: lid }); if (r.error) throw r.error; },
              float: (id, t, n) => { if (typeof addLectureFloatingComment === 'function') addLectureFloatingComment(id, t, n); } };
          }
          return null;
        }

        function meetingChatFmtTime(iso){
          try { return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
        }

        // A reply is stored inside the message text, no database change:
        // \u2063 name \u2063 quote \u2063 message
        function meetingChatParse(text){
          const t = String(text || '');
          if (t.charAt(0) === '\u2063') {
            const p = t.split('\u2063');
            if (p.length >= 4) return { rname: p[1], rquote: p[2], body: p.slice(3).join('\u2063') };
          }
          return { rname: '', rquote: '', body: t };
        }
        function meetingChatBodyHTML(m, mine){
          const p = meetingChatParse(m.text);
          const quote = p.rname ? `<div style="background:${mine ? 'var(--sent-quote)' : 'rgba(30,144,255,.10)'};border-radius:8px;padding:5px 9px;margin:-2px 0 6px;font-size:12.5px;line-height:1.3;white-space:normal;"><div style="font-weight:700;opacity:.95;">${escapeHtml(p.rname)}</div><div style="opacity:.85;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">${previewWithIconHTML(p.rquote)}</div></div>` : '';
          return quote + escapeHtml(p.body);
        }
        let meetingChatReply = null;
        function meetingChatShowReply(){
          const bar = document.getElementById('meeting-chat-replybar');
          if (!bar) return;
          if (!meetingChatReply) { bar.style.display = 'none'; bar.innerHTML = ''; meetingChatPlacePage(); return; }
          bar.style.display = 'flex';
          bar.innerHTML = `<div class="cv-quote bar"><b>${escapeHtml(meetingChatReply.name)}</b><span>${previewWithIconHTML(meetingChatReply.text)}</span><button type="button" onclick="meetingChatSetReply(-1)" aria-label="Cancel reply"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
          meetingChatPlacePage();
        }
        function meetingChatSetReply(i){
          const m = (i === null || i === undefined) ? null : meetingChat.messages[i];
          meetingChatReply = m ? { name: m.mine ? 'You' : (m.name || 'Someone'), text: meetingChatParse(m.text).body.slice(0, 80) } : null;
          meetingChatShowReply();
          if (m) { const inp = document.getElementById('meeting-chat-input'); if (inp) inp.focus(); }
        }
        // Drag a message sideways to reply to it
        (function(){
          let st = null;
          document.addEventListener('touchstart', (e) => {
            const row = e.target.closest && e.target.closest('[data-mc-i],[data-cv-key]');
            if (!row || e.touches.length !== 1) { st = null; return; }
            st = { row, i: row.getAttribute('data-mc-i') !== null ? +row.getAttribute('data-mc-i') : null, key: row.getAttribute('data-cv-key'), x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, lock: '', hit: false };
          }, { passive: true });
          document.addEventListener('touchmove', (e) => {
            if (!st) return;
            const dx = e.touches[0].clientX - st.x, dy = e.touches[0].clientY - st.y;
            if (!st.lock) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.4) st.lock = 'h'; else if (Math.abs(dy) > 8) { st = null; return; } else return; }
            /* WhatsApp feel: the message follows the finger, then gets heavier past the trigger point */
            const raw = dx > 0 ? dx : 0, TRIG = 56;
            const d = raw < TRIG ? raw : Math.min(96, TRIG + (raw - TRIG) * 0.28);
            st.dx = d;
            const b = st.row.firstElementChild; if (!b) return;
            st.row.style.transform = 'translateX(' + d + 'px)'; st.row.style.transition = 'none';
            let ic = st.row.querySelector('[data-mc-arrow]');
            if (!ic) {
              ic = document.createElement('div'); ic.setAttribute('data-mc-arrow', '1');
              ic.style.cssText = 'position:absolute;left:-46px;top:50%;margin-top:-17px;width:34px;height:34px;border-radius:50%;background:rgba(128,128,128,.28);color:#54656f;display:flex;align-items:center;justify-content:center;pointer-events:none;will-change:transform,opacity;';
              ic.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>';
              st.row.style.position = 'relative'; st.row.appendChild(ic);
            }
            const p = Math.min(1, raw / TRIG);
            ic.style.opacity = String(Math.min(1, raw / 28));
            if (!st.hit) { ic.style.transition = 'none'; ic.style.transform = 'scale(' + (0.55 + 0.45 * p) + ')'; }
            if (raw >= TRIG && !st.hit) {
              /* trigger point reached: the circle pops and turns blue, and the phone gives a tick */
              st.hit = true;
              ic.style.transition = 'transform .16s cubic-bezier(.3,1.6,.5,1), background .16s, color .16s';
              ic.style.transform = 'scale(1.18)'; ic.style.background = 'rgba(30,144,255,.20)'; ic.style.color = '#1e90ff';
              setTimeout(() => { if (ic.isConnected) ic.style.transform = 'scale(1)'; }, 150);
              try { navigator.vibrate && navigator.vibrate(12); } catch (x) {}
            } else if (raw < TRIG - 6 && st.hit) {
              /* pulled back under the trigger point: it is cancelled again */
              st.hit = false; ic.style.transition = 'transform .12s, background .12s, color .12s';
              ic.style.background = 'rgba(128,128,128,.28)'; ic.style.color = '#54656f';
            }
            if (e.cancelable) e.preventDefault();
          }, { passive: false });
          function end(){
            if (!st) return;
            const { row, i, key, hit } = st; st = null;
            row.style.transition = 'transform .24s cubic-bezier(.2,.8,.2,1)'; row.style.transform = '';
            { const a0 = row.querySelector('[data-mc-arrow]'); if (a0) { a0.style.transition = 'opacity .18s, transform .18s'; a0.style.opacity = '0'; } }
            setTimeout(() => { const a = row.querySelector('[data-mc-arrow]'); if (a) a.remove(); }, 260);
            if (hit) { if (key) convoSetReply(key); else meetingChatSetReply(i); }
          }
          document.addEventListener('touchend', end, { passive: true });
          document.addEventListener('touchcancel', end, { passive: true });
        })();

        // ---- Swipe to reply in normal chats (same hidden-quote trick as the call chat) ----
        let convoReply = null;
        // Turn web addresses in a message into tappable links. Stittch links (?post=, ?meeting=, ?joinCollab=,
        // ?joinLecture=, ?glimpse=) open inside the app; anything else opens in a new tab.
        function linkifyChatText(text){
          const esc = escapeHtml(String(text == null ? '' : text));
          return esc.replace(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi, function(m){
            let url = m, tail = '';
            const t = /[.,!?;:)\]]+$/.exec(url);
            if (t) { tail = t[0]; url = url.slice(0, url.length - tail.length); }
            if (!url) return m;
            const href = /^https?:/i.test(url) ? url : 'https://' + url;
            return '<a href="' + href + '" target="_blank" rel="noopener noreferrer" onclick="return openChatLink(event,this)" onmousedown="event.stopPropagation()" ontouchstart="event.stopPropagation()" style="text-decoration:underline;color:inherit;word-break:break-all;">' + url + '</a>' + tail;
          });
        }
        function openChatLink(ev, a){
          try {
            const u = new URL(a.getAttribute('href'), window.location.href);
            const sameSite = u.origin === window.location.origin;
            if (!sameSite) return true;
            const q = u.searchParams;
            let post = q.get('post'), meeting = q.get('meeting'), collab = q.get('joinCollab'), lecture = q.get('joinLecture'), glimpse = q.get('glimpse');
            const joinClass = q.get('joinClass'), course = q.get('course'), challenge = q.get('joinChallenge'); let opp = q.get('opp');
            const om = /^\/o\/([^/]+)\/?$/.exec(u.pathname); if (om && !opp) opp = decodeURIComponent(om[1]);
            // Shared post and profile links are /p/<id> and /u/<username>
            let uname = null;
            const pm = /^\/p\/([^/]+)\/?$/.exec(u.pathname); if (pm && !post) post = decodeURIComponent(pm[1]);
            const um = /^\/u\/([^/]+)\/?$/.exec(u.pathname); if (um) uname = decodeURIComponent(um[1]);
            if (!(post || meeting || collab || lecture || glimpse || joinClass || course || challenge || uname || opp)) return true;
            ev.preventDefault();
            if (uname) { history.replaceState(null, '', window.location.pathname + '?u=' + encodeURIComponent(uname)); if (typeof checkPendingProfileLink === 'function') checkPendingProfileLink(); }
            else if (joinClass) openOldSpaceLink();
            else if (course && typeof openCourseById === 'function') openCourseById(course);
            else if (opp && typeof openJobDetail === 'function') { history.replaceState(null, '', window.location.pathname + '?opp=' + encodeURIComponent(opp)); if (typeof checkPendingOppLink === 'function') checkPendingOppLink(); }
            else if (challenge && typeof joinChallengeByCode === 'function') { joinChallengeByCode(String(challenge).trim().toUpperCase()); }
            else if (post) (typeof openPostInFeed === 'function' ? openPostInFeed : openPostById)(isNaN(Number(post)) ? post : Number(post));
            else if (meeting) openMeetingByCode(meeting);
            else if (collab) { history.replaceState(null, '', window.location.pathname + '?joinCollab=' + encodeURIComponent(collab) + (q.get('k') ? '&k=' + encodeURIComponent(q.get('k')) : '')); checkPendingCollabLinkJoin(); }
            else if (lecture) { history.replaceState(null, '', window.location.pathname + '?joinLecture=' + encodeURIComponent(lecture)); if (typeof checkPendingLectureLinkJoin === 'function') checkPendingLectureLinkJoin(); }
            else if (glimpse && typeof openGlimpseById === 'function') openGlimpseById(glimpse);
            return false;
          } catch (e) { return true; }
        }

        // Who a quote belongs to, seen from this side: my own words say "You"
        function convoQuoteName(n, mine){
          const me = avMe(), meta = convoMeta[activeConvoId] || {};
          if (n === 'You') return mine ? 'You' : (meta.icon === 'users' ? 'You' : (meta.name || n));   // older messages saved "You" from the sender's side
          return me && n === me ? 'You' : n;
        }
        // What kind of file it is, in words, and its name as it is now
        const CONVO_KINDS = { doc: 'Document', sheet: 'Spreadsheet', slides: 'Slides', assignment: 'Assignment', quiz: 'Quiz', exam: 'Exam', practice: 'Practice' };
        function convoFileKind(f){
          if (CONVO_KINDS[f.kind] && /^stitch\/(livefile|work)$/.test(f.type || '')) return CONVO_KINDS[f.kind];
          const ext = String(convoDocExt(f.name || '') || '').toLowerCase(), t = String(f.type || '');
          if (ext === 'pdf' || /pdf/.test(t)) return 'PDF';
          if (/^(docx?|odt|rtf)$/.test(ext)) return 'Word document';
          if (/^(xlsx?|xlsm|ods)$/.test(ext)) return 'Excel spreadsheet';
          if (/^(pptx?|odp)$/.test(ext)) return 'PowerPoint slides';
          if (ext === 'csv') return 'CSV spreadsheet';
          if (ext === 'txt' || ext === 'md') return 'Text file';
          if (/^(zip|rar|7z)$/.test(ext)) return 'ZIP file';
          if (/^audio\//.test(t) || /^(mp3|m4a|wav|ogg|aac)$/.test(ext)) return 'Audio';
          return ext && ext.length < 6 ? ext.toUpperCase() + ' file' : 'File';
        }
        // The file a message carries when it has no words of its own (photos, videos and voice notes are not files here)
        function convoFileOf(m){
          if (!m || m.voice || meetingChatParse(m.text).body) return null;
          const all = (m.attachments || []).filter(Boolean), f = all[0];
          if (!f || /^(image|video)\//.test(f.type || '') || (/^stitch\//.test(f.type || '') && !/^stitch\/(livefile|work)$/.test(f.type))) return null;
          const name = (f.type === 'stitch/livefile' && window.LW && LW.nameNow && LW.nameNow(f.fileId)) || f.name || (/^stitch\//.test(f.type || '') ? 'Untitled' : 'File');
          return { name, kind: convoFileKind(f) + (all.length > 1 ? ', and ' + (all.length - 1) + ' more' : ''), id: f.type === 'stitch/livefile' ? String(f.fileId || '') : '' };
        }
        // The line a reply quotes: the words, or what was sent (a file shows its name)
        function convoReplyLabel(m){
          const body = meetingChatParse(m.text).body; if (body) return body;
          if (m.voice) return '\ud83c\udfa4 Voice message' + (m.voice.duration ? ' (' + formatCallTime(m.voice.duration) + ')' : '');
          const a = (m.attachments || []).filter(Boolean), t = x => a.some(f => f.type && f.type.indexOf(x) === 0);
          if (t('image/')) return '\ud83d\udcf7 Photo';
          if (t('video/')) return '\ud83d\udcf9 Video';
          const f = a[0]; if (!f) return 'Attachment';
          const file = convoFileOf(m); if (file) return (/^stitch\//.test(f.type || '') ? '\ud83d\udcc4 ' : '\ud83d\udcce ') + file.name;
          if (f.type === 'stitch/post') return 'Post';
          if (f.type === 'stitch/challenge') return 'Challenge';
          if (f.type === 'stitch/glimpse') return 'Glimpse';
          return 'Attachment';
        }
        // Long ones end in dots
        function convoShortLabel(t){ t = String(t || ''); const c = Array.from(t); return c.length > 80 ? c.slice(0, 79).join('').trim() + '\u2026' : t; }
        // The message a reply is quoting
        function convoQuoteFind(id, msg){
          const list = conversationMessages[id] || [], i = list.indexOf(msg); if (i < 1) return null;
          const p = meetingChatParse(msg.text), mems = (convoMeta[id] || {}).members || [], group = (convoMeta[id] || {}).icon === 'users';
          const says = m => { const l = convoReplyLabel(m); return l === p.rquote || convoShortLabel(l) === p.rquote || l.slice(0, 80) === p.rquote || (p.rquote === 'Attachment' && !meetingChatParse(m.text).body && (m.attachments || []).length > 0); };
          const by = m => m.from === 'me' ? (avMe() || 'You') : group ? ((mems.find(x => x.otherUserId === m.fromUser) || {}).name || '') : ((convoMeta[id] || {}).name || '');
          const before = list.slice(0, i).filter(m => m.from !== 'system'), isFile = m => (m.attachments || []).some(f => f && f.type === 'stitch/livefile');
          let hits = before.filter(says);
          if (!hits.length && p.rquote.indexOf('\ud83d\udcc4') === 0) hits = before.filter(m => isFile(m) && (m.attachments || []).some(f => '\ud83d\udcc4 ' + (f.name || '') === p.rquote));
          if (!hits.length && p.rquote.indexOf('\ud83d\udcc4') === 0) hits = before.filter(isFile);   // it was renamed since: the last document shared before the reply
          return hits.filter(x => by(x) === p.rname).pop() || hits.pop() || null;
        }
        // Tapping the quote goes to the message it came from and lights it up. It never opens the file.
        function convoQuoteTap(ev, el){
          if ((typeof msgSel !== 'undefined' && msgSel) || Date.now() - lastMsgLongPressAt < 800) return;
          const row = el.closest('[data-cv-key]'); if (!row) return; ev.stopPropagation();
          const key = row.dataset.cvKey, at = key.lastIndexOf('|'), id = key.slice(0, at), time = Number(key.slice(at + 1));
          const m = convoQuoteFind(id, (conversationMessages[id] || []).find(x => (x.time || 0) === time));
          if (m) convoJumpToMessage(m.time);
        }
        // What stands under the name in a quote. A file: its name (long ones end in dots), then what kind of file it is
        function convoQuoteWhatHTML(quote, src){
          const isFile = /^(?:\ud83d\udcc4|\ud83d\udcce)/.test(quote) || quote === 'Attachment';
          if (!isFile) return `<span>${previewWithIconHTML(quote)}</span>`;
          let f = src && convoFileOf(src);
          if (!f) {
            const name = quote.replace(/^(?:\ud83d\udcc4|\ud83d\udcce)\s*/, '');
            if (quote === 'Attachment') return `<span>${src ? previewWithIconHTML(convoReplyLabel(src) === 'Attachment' ? 'File' : convoReplyLabel(src)) : 'File'}</span>`;
            f = { name, kind: quote.indexOf('\ud83d\udcc4') === 0 ? 'Document' : convoFileKind({ name }), id: '' };
          }
          return `<span class="cv-qf"><i${f.id ? ` data-lwname="${escapeHtml(f.id)}"` : ''}>${escapeHtml(f.name)}</i><small>${escapeHtml(f.kind)}</small></span>`;
        }
        // The message being answered, shown on top of the answer
        function convoQuoteHTML(text, mine, msg){
          const p = meetingChatParse(text);
          if (!p.rname) return '';
          const src = msg && /^(?:\ud83d\udcc4|\ud83d\udcce|Attachment$)/.test(p.rquote) ? convoQuoteFind(activeConvoId, msg) : null;
          return `<div class="cv-quote${mine ? ' mine' : ''}" role="button" onclick="convoQuoteTap(event,this)" style="cursor:pointer"><b>${escapeHtml(convoQuoteName(p.rname, mine))}</b>${convoQuoteWhatHTML(p.rquote, src)}</div>`;
        }
        // One to three emojis and nothing else: shown big, without a bubble. Returns how many (0 = an ordinary message).
        function convoBigEmoji(m){
          const t = String((m && m.text) || '').replace(/\s+/g, '');
          if (!t || t.length > 40 || m.unsent || m.voice || (m.attachments || []).length || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(t)) return 0;
          if (!/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200d|\ufe0f)+$/u.test(t)) return 0;
          const n = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)).length : Array.from(t.replace(/\ufe0f/g, '')).length;
          return n <= 3 ? n : 0;
        }
        // A new one pops in once. The chat is redrawn while that happens, so the pop carries on from where it was.
        const convoPopSeen = {};
        function convoPopStyle(m){
          const k = m.localId || m.id || m.time, now = Date.now();
          if (!convoPopSeen[k]) { if (Math.abs(now - Number(m.time || 0)) > 4000) return ''; convoPopSeen[k] = now; }
          const gone = now - convoPopSeen[k];
          return gone < 420 ? `animation:emjPop .42s cubic-bezier(.3,1.5,.5,1) both;animation-delay:-${gone}ms;` : '';
        }
        function convoTextHTML(text, mine, msg){
          const p = meetingChatParse(text);
          const q = convoQuoteHTML(text, mine, msg);
          return q + convoMentionize(linkifyChatText(p.body), mine);
        }
        function convoShowReply(){
          const bar = document.getElementById('convo-reply-bar');
          if (!bar) return;
          if (!convoReply || convoReply.convoId !== activeConvoId) { convoReply = null; bar.style.display = 'none'; bar.innerHTML = ''; return; }
          bar.style.display = 'flex';
          bar.innerHTML = `<div style="min-width:0;flex:1;padding-left:4px;"><div style="font-size:12.5px;font-weight:700;color:#1e90ff;" class="truncate">${escapeHtml(convoReply.name)}</div><div style="font-size:13px;color:#6b7280;" class="${convoReply.src && convoFileOf(convoReply.src) ? '' : 'truncate'}">${convoQuoteWhatHTML(convoReply.text, convoReply.src)}</div></div><button type="button" onclick="convoClearReply()" aria-label="Cancel reply" style="width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#6b7280;flex-shrink:0;font-size:18px;line-height:1;">&times;</button>`;
        }
        function convoClearReply(){ convoReply = null; convoShowReply(); }
        function convoSetReply(key){
          const sep = key.lastIndexOf('|');
          const convoId = key.slice(0, sep), ts = Number(key.slice(sep + 1));
          const m = (conversationMessages[convoId] || []).find(x => (x.time || 0) === ts);
          if (!m || isMsgGone(m)) return;
          const isCallEntry = m.from === 'system';
          if (isCallEntry && !/(voice|video) call/i.test(String(m.text || ''))) return;
          const body = isCallEntry ? ((/video/i.test(m.text) ? '\ud83d\udcf9 Video call' : '\ud83d\udcde Voice call') + (/missed/i.test(m.text) ? ', missed' : '')) : meetingChatParse(m.text).body;
          const label = body || convoReplyLabel(m);
          const meta = convoMeta[convoId] || {};
          const mem = meta.icon === 'users' && m.fromUser ? (meta.members || []).find(x => x.otherUserId === m.fromUser) : null;
          convoReply = { convoId, name: (m.from === 'me' || (isCallEntry && m.callDir === 'out')) ? (avMe() || 'You') : ((mem && mem.name) || meta.name || 'Them'), text: convoShortLabel(label), src: m };
          convoShowReply();
          // While a voice note is being recorded the keyboard stays down: the quote joins the recording
          const inp = document.getElementById('convo-input'); if (inp && !convoRecording) inp.focus();
        }

        function meetingChatMsgHTML(m){
          const mine = !!m.mine;
          const name = escapeHtml(m.name || 'Someone');
          return `
            <div style="display:flex;flex-direction:column;align-items:${mine ? 'flex-end' : 'flex-start'};margin:6px 0;">
              ${mine ? '' : `<span style="font-size:11px;font-weight:700;color:var(--cu-sub);margin:0 10px 2px;">${name}</span>`}
              <div class="${mine ? 'text-white' : 'bg-gray-100 text-gray-700'}" style="max-width:82%;padding:10px 16px;font-size:14px;line-height:1.4;word-break:break-word;white-space:pre-wrap;${mine ? 'background:var(--sent-bubble);border-radius:20px 20px 0 20px;' : 'border-radius:20px 20px 20px 0;'}${m.failed ? 'opacity:.55;' : ''}">${meetingChatBodyHTML(m, mine)}</div>
              <span style="font-size:10px;color:var(--cu-sub);margin:2px 10px 0;">${m.failed ? 'Not sent \u00b7 tap to retry' : (m.pending ? 'Sending\u2026' : meetingChatFmtTime(m.created_at))}</span>
            </div>`;
        }

        function meetingChatListHTML(){
          const noun = (meetingChat.ctx && meetingChat.ctx.noun) || 'call';
          if (meetingChat.loading && !meetingChat.messages.length) return `<div style="text-align:center;color:var(--cu-sub);font-size:13px;padding:40px 0;">Loading messages\u2026</div>`;
          if (!meetingChat.messages.length) return `<div style="text-align:center;color:var(--cu-sub);font-size:13px;padding:40px 24px;">No messages yet.<br>Say something. Everyone in this ${noun} can read it.</div>`;
          return meetingChat.messages.map((m, i) => `<div data-mc-i="${i}"${m.failed ? ` onclick="retryMeetingChatMessage(${i})"` : ''}>${meetingChatMsgHTML(m)}</div>`).join('');
        }

        function meetingChatRender(forceBottom){
          const list = document.getElementById('meeting-chat-list');
          if (!list) return;
          const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
          list.innerHTML = meetingChatListHTML();
          if (forceBottom || nearBottom) list.scrollTop = list.scrollHeight;
        }

        function meetingChatPlacePage(){
          const page = document.getElementById('meeting-chat-page');
          if (!page) return;
          // The keyboard overlays the page, so measure it and end the page right above it.
          // That keeps the message box visible while typing.
          const input = document.getElementById('meeting-chat-input');
          const focused = !!(input && document.activeElement === input);
          const inset = (typeof getKeyboardInset === 'function') ? getKeyboardInset(focused) : 0;
          const open = inset > 0;
          // The page always covers the whole screen (so nothing from the call screen can show through
          // while the keyboard opens/closes); the keyboard's height is taken off the bottom as padding.
          page.style.top = '0px';
          page.style.boxSizing = 'border-box';
          page.style.height = window.innerHeight + 'px';
          // On desktop the chat covers only the call screen (not the whole window)
          if (window.innerWidth >= 1100) {
            const scr = document.querySelector('#overlay .cu-screen, #call-screen, #lecture-call-screen');
            if (scr) {
              const r = scr.getBoundingClientRect();
              const padL = parseFloat(getComputedStyle(scr).paddingLeft) || 0;
              if (r.width > 200) { page.style.left = (r.left + padL) + 'px'; page.style.right = 'auto'; page.style.width = (r.width - padL) + 'px'; }
            }
          } else { page.style.left = '0px'; page.style.right = '0px'; page.style.width = ''; }
          page.style.paddingBottom = inset + 'px';
          const bar = document.getElementById('meeting-chat-bar');
          if (bar) bar.style.paddingBottom = open ? '10px' : 'calc(env(safe-area-inset-bottom,0px) + 10px)';
          const list = document.getElementById('meeting-chat-list');
          if (list) list.scrollTop = list.scrollHeight;
        }

        function meetingChatMapRow(r){
          return { id: r.id, user_id: r.user_id, name: r.author_name || 'Someone', text: r.text, created_at: r.created_at, mine: !!(meetingChat.myId && r.user_id === meetingChat.myId) };
        }

        function meetingChatAdd(row){
          if (meetingChat.messages.some(m => m.id === row.id)) return;
          meetingChat.messages.push(meetingChatMapRow(row));
        }

        async function meetingChatLoadHistory(){
          const sb = getSupabaseClient();
          const ctx = meetingChat.ctx;
          if (!sb || !ctx) return;
          meetingChat.loading = true;
          try {
            if (meetingChat.ready) await meetingChat.ready;
            if (!meetingChat.myId) meetingChat.myId = await getCurrentUserId();
            const { data, error } = await sb.from(ctx.table)
              .select('id,user_id,author_name,text,created_at')
              .eq(ctx.keyCol, ctx.key).order('id', { ascending: true }).limit(500);
            if (error) throw error;
            if (meetingChat.ctx !== ctx) return;
            const pending = meetingChat.messages.filter(m => m.pending || m.failed);
            meetingChat.messages = (data || []).map(meetingChatMapRow).concat(pending);
          } catch (e) { console.warn('call chat history failed:', e); }
          meetingChat.loading = false;
          meetingChatRender(true);
        }

        function meetingChatSubscribe(){
          const sb = getSupabaseClient();
          const ctx = callChatCtx();
          if (!sb || !ctx) return;
          meetingChatTeardown();
          meetingChat.ctx = ctx;
          meetingChat.meetingId = ctx.key;
          meetingChat.messages = []; meetingChat.unread = 0;
          getCurrentUserId().then(id => { meetingChat.myId = id; });
          const key = ctx.key;
          meetingChat.ready = (async () => {
            if (ctx.join) { try { await ctx.join(sb); } catch (e) { console.warn('call chat join failed:', e); } }
            if (meetingChat.meetingId !== key) return;
            meetingChat.channel = sb.channel('call-chat:' + key)
              .on('postgres_changes', { event: 'INSERT', schema: 'public', table: ctx.table, filter: `${ctx.keyCol}=eq.${key}` }, ({ new: row }) => {
                if (!row || meetingChat.meetingId !== key) return;
                if (meetingChat.myId && row.user_id === meetingChat.myId) {
                  // my own message echoing back: swap the pending copy for the saved one
                  const i = meetingChat.messages.findIndex(m => m.pending && m.text === row.text);
                  if (i >= 0) meetingChat.messages[i] = meetingChatMapRow(row);
                  else meetingChatAdd(row);
                  meetingChatRender(true);
                  return;
                }
                meetingChatAdd(row);
                if (meetingChat.open) meetingChatRender(false);
                else {
                  meetingChat.unread++;
                  ctx.float('m' + row.id, String(row.text || '').slice(0, 200), row.author_name || 'Someone');
                }
              })
              .subscribe();
          })();
        }

        function meetingChatTeardown(){
          const sb = getSupabaseClient();
          if (meetingChat.channel && sb) { try { sb.removeChannel(meetingChat.channel); } catch (e) {} }
          meetingChat.channel = null; meetingChat.ready = null;
          closeMeetingChatPage();
          meetingChat.messages = []; meetingChat.unread = 0; meetingChat.meetingId = null; meetingChat.ctx = null;
        }

        function openMeetingChatPage(){
          const ctx = callChatCtx();
          if (!ctx || document.getElementById('meeting-chat-page')) return;
          if (!meetingChat.ready || !meetingChat.ctx || meetingChat.ctx.key !== ctx.key) meetingChatSubscribe();
          meetingChat.open = true; meetingChat.unread = 0;
          const page = document.createElement('div');
          page.id = 'meeting-chat-page';
          page.style.cssText = 'position:fixed;left:0;right:0;top:0;height:100%;z-index:99990;display:flex;flex-direction:column;background:var(--cu-bg);color:var(--cu-fg);';
          page.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;padding:calc(var(--top-safe-pad, env(safe-area-inset-top,0px)) + 10px) 12px 10px;border-bottom:1px solid var(--cu-line);flex-shrink:0;">
              <button onclick="closeMeetingChatPage()" title="Back to call" class="mc-back-bold" style="width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--cu-soft);color:var(--cu-fg);">${Icon('arrowLeft','w-5 h-5')}</button>
              <div style="min-width:0;flex:1;text-align:center;">
                <div style="font-size:18px;font-weight:700;font-family:'Gendy','Montserrat',sans-serif;" class="truncate">${escapeHtml(ctx.heading)}</div>
              </div>
              <div style="width:40px;height:40px;flex-shrink:0;" aria-hidden="true"></div>
            </div>
            <div id="meeting-chat-list" style="flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:10px 12px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;"></div>
            <div id="meeting-chat-replybar" style="display:none;align-items:center;gap:8px;padding:8px 12px;flex-shrink:0;background:var(--cu-bg);"></div>
            <div id="meeting-chat-bar" style="display:flex;align-items:center;gap:10px;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);border-top:1px solid var(--cu-line);flex-shrink:0;background:var(--cu-bg);">
              <div style="flex:1;min-width:0;height:46px;border-radius:999px;display:flex;align-items:center;gap:4px;padding:0 6px 0 8px;background:var(--cu-soft);color:var(--cu-fg);">
                ${emojiButtonHTML('meeting-chat-input', '', 'width:34px;height:34px;border-radius:50%;opacity:.8;')}
                <input id="meeting-chat-input" type="text" placeholder="Type a message..." maxlength="1000" enterkeyhint="send" autocomplete="off"
                  style="flex:1;min-width:0;height:44px;padding:0 6px;font-size:16px;outline:none;border:0;background:transparent;color:var(--cu-fg);"
                  onkeydown="if(event.key==='Enter'){event.preventDefault();sendMeetingChatMessage();}">
              </div>
              <button onclick="sendMeetingChatMessage()" title="Send" style="width:46px;height:46px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;background:rgba(30,144,255,.72);">${Icon('send','w-5 h-5')}</button>
            </div>`;
          document.body.appendChild(page);
          meetingChatPlacePage();
          meetingChat.vvHandler = meetingChatPlacePage;
          if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', meetingChat.vvHandler);
            window.visualViewport.addEventListener('scroll', meetingChat.vvHandler);
          }
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', meetingChat.vvHandler);
          window.addEventListener('resize', meetingChat.vvHandler);
          const chatInput = document.getElementById('meeting-chat-input');
          if (chatInput) {
            chatInput.addEventListener('focus', () => { setTimeout(meetingChatPlacePage, 60); setTimeout(meetingChatPlacePage, 300); });
            chatInput.addEventListener('blur', () => setTimeout(meetingChatPlacePage, 60));
          }
          meetingChatRender(true);
          meetingChatLoadHistory();
          setTimeout(() => { const i = document.getElementById('meeting-chat-input'); if (i) i.focus(); }, 80);
        }

        function closeMeetingChatPage(){
          meetingChat.open = false; meetingChatReply = null;
          if (window.visualViewport && meetingChat.vvHandler) {
            window.visualViewport.removeEventListener('resize', meetingChat.vvHandler);
            window.visualViewport.removeEventListener('scroll', meetingChat.vvHandler);
          }
          if (meetingChat.vvHandler) {
            if (navigator.virtualKeyboard) navigator.virtualKeyboard.removeEventListener('geometrychange', meetingChat.vvHandler);
            window.removeEventListener('resize', meetingChat.vvHandler);
          }
          meetingChat.vvHandler = null;
          const page = document.getElementById('meeting-chat-page');
          if (page) page.remove();
        }

        async function sendMeetingChatMessage(retryIdx){
          const ctx = meetingChat.ctx || callChatCtx();
          if (!ctx) return;
          const input = document.getElementById('meeting-chat-input');
          let text, entry;
          if (typeof retryIdx === 'number' && meetingChat.messages[retryIdx]) {
            entry = meetingChat.messages[retryIdx]; text = entry.text; entry.failed = false; entry.pending = true;
          } else {
            text = input ? input.value.trim() : '';
            if (!text) return;
            if (meetingChatReply) {
              const pre = '\u2063' + meetingChatReply.name + '\u2063' + meetingChatReply.text + '\u2063';
              text = pre + text.slice(0, Math.max(1, 1000 - pre.length));
              meetingChatReply = null; meetingChatShowReply();
            } else text = text.slice(0, 1000);
            entry = { id: 'tmp' + Date.now(), name: meetingMyName(), text, created_at: new Date().toISOString(), mine: true, pending: true };
            meetingChat.messages.push(entry);
            if (input) { input.value = ''; input.focus(); }
          }
          meetingChatRender(true);
          const sb = getSupabaseClient();
          try {
            if (!sb) throw new Error('offline');
            if (meetingChat.ready) await meetingChat.ready;
            const row = Object.assign({ author_name: meetingMyName(), text }, ctx.extra);
            row[ctx.keyCol] = ctx.key;
            const { data, error } = await sb.from(ctx.table).insert(row).select('id,user_id,author_name,text,created_at').single();
            if (error) throw error;
            const i = meetingChat.messages.indexOf(entry);
            const saved = meetingChatMapRow(data); saved.mine = true;
            if (meetingChat.messages.some(m => m.id === data.id)) { if (i >= 0) meetingChat.messages.splice(i, 1); }
            else if (i >= 0) meetingChat.messages[i] = saved;
          } catch (e) {
            console.warn('call chat send failed:', e);
            entry.pending = false; entry.failed = true;
          }
          meetingChatRender(true);
        }
        function retryMeetingChatMessage(i){ sendMeetingChatMessage(i); }

        // Signals from other people in the meeting (never echoed back to the sender)
        function meetingReceiveExtra(payload){
          if (!activeMeeting || !isMeetingConvo(callState.convoId)) return;
          const id = String(payload.id || '').slice(0, 60) || ('x' + Date.now());
          const name = String(payload.name || 'Someone').slice(0, 60);
          if (payload.kind === 'meeting_reaction') addMeetingFloatReaction(id, String(payload.icon || ''), name);
          else if (payload.kind === 'meeting_comment') addMeetingFloatComment(id, String(payload.text || '').slice(0, 200), name);
        }

        // Admins can end the meeting for everyone. The server decides who may; other people's
        // apps double-check with the server before leaving, so a spoofed signal can't kick anyone.
        function confirmEndMeetingForAll(){
          openAppConfirmModal('End meeting for everyone?', 'Everyone will be removed from the call.', 'End', () => endMeetingForAll(), 'phoneHangup');
        }

        async function endMeetingForAll(){
          if (!activeMeeting) return;
          const sb = getSupabaseClient();
          if (sb) {
            try {
              // Raises 'admin_only' for anyone who isn't the host or an admin
              const { data, error } = await sb.rpc('end_meeting', { p_meeting: activeMeeting.id });
              if (!error && data) sendCallSignal({ kind: 'meeting_end' });
            } catch (e) { console.warn('end_meeting failed:', e); }
          }
          endCall();
        }

        async function meetingHandleEndSignal(){
          if (!activeMeeting) return;
          const code = activeMeeting.code;
          const res = await fetchMeetingByCode(code);
          if (!activeMeeting || activeMeeting.code !== code) return;
          if (res.status === 'ok' && (res.state === 'ended' || res.state === 'cancelled')) {
            pushBellNotification('Meeting ended', 'The host ended this meeting.');
            endCall(true);
          }
        }

        // Shows real names/photos for people who join (the signaling only carries user ids).
        async function meetingResolvePeer(userId){
          const meta = activeMeeting ? convoMeta['meeting:' + activeMeeting.code] : null;
          if (!meta || !userId) return;
          if ((meta.members || []).some(m => m.otherUserId === userId)) return;
          const member = { otherUserId: userId, name: 'Someone', icon: 'user', avatarBg: 'bg-blue-50', photo: null, mine: false };
          meta.members.push(member);
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('name,username,photo').eq('user_id', userId).maybeSingle();
            if (data) { member.name = data.name || data.username || 'Someone'; member.photo = data.photo || null; }
          } catch (e) { /* keep the placeholder name */ }
          const screen = document.getElementById('call-screen');
          if (screen && callState.convoId === 'meeting:' + (activeMeeting && activeMeeting.code)) {
            screen.outerHTML = callHTML();
            attachCallLocalVideo();
            attachCallRemoteVideo();
          }
        }

        // Opens a meeting from a push notification tap (sw.js posts 'open-meeting').
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.addEventListener('message', (e) => {
            const d = e && e.data;
            if (d && d.type === 'open-meeting' && d.code) openMeetingByCode(d.code);
            if (d && d.type === 'open-livefile' && d.fileId && window.LW) LW.openFile(d.fileId, null, { comment: d.commentId || null });
            if (d && d.type === 'open-collabwork' && d.workId && window.CW) CW.openWork(d.workId);
            // Tapping a "wants to connect" push opens Messages > Requests.
            // A call push while the app is in the background rings like a normal call.
            if (d && d.type === 'call-push' && d.data && d.data.convoId) {
              try {
                const cd = d.data;
                // A call push only rings while the call is still live: older taps/pushes never ring
                const _age = cd.sentAt ? (Date.now() - Number(cd.sentAt)) : Infinity;
                if (_age > 40000 && (d.click || cd.sentAt)) { try { closeCallNotifications(cd.convoId); } catch (e) {} return; }
                if (incomingCallInfo && document.visibilityState === 'visible') closeCallNotifications(cd.convoId);
                if (!incomingCallInfo && !callState.convoId) {
                  handleIncomingCallRing({ convoId: cd.convoId, type: cd.type || 'audio', fromUserId: cd.fromUserId, callerName: cd.callerName || 'Someone', callerPhoto: cd.avatar || null, groupName: cd.groupName || null });
                }
              } catch (err) {}
            }
            if (d && d.type === 'open-requests') {
              try { if (typeof switchTab === 'function') switchTab(3); inboxFilterTab('requests'); loadIncomingConnectionRequests(); } catch (err) {}
            }
          });
        }


// Re-fit open document pages when the screen is rotated or resized
window.addEventListener('resize', function(){
  try { if (typeof convoDocViewerState !== 'undefined' && convoDocViewerState && typeof convoDocViewerState.fit === 'function') convoDocViewerState.fit(); } catch (e) {}
});


// (The drag-to-resize handle on the chat list was removed: the list keeps one fixed width.)

// New collaboration (name step and contacts step): the Next / Create button sits just above the phone keyboard while you type,
// instead of being hidden behind it (the page lets the keyboard cover content, so the footer is lifted by the keyboard height).
(function(){
  function ncLift(){
    const feet = document.querySelectorAll('.nc-foot');
    if (!feet.length) return;
    const ae = document.activeElement;
    const typing = !!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable));
    let inset = 0;
    if (typing) {
      const vv = window.visualViewport;
      if (vv) inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const vk = navigator.virtualKeyboard;
      if (vk && vk.boundingRect) inset = Math.max(inset, Math.round(vk.boundingRect.height || 0));
    }
    // If the phone has not reported the keyboard yet, use the height it had last time it was open
    if (typing && inset < 40) { try { if (typeof __kbLastReal !== 'undefined' && __kbLastReal > 100) inset = __kbLastReal; } catch (e) {} }
    const open = typing && inset > 40;
    feet.forEach(function(f){
      f.style.marginBottom = ''; f.style.paddingBottom = '';
      if (open) {
        // Pinned just above the keyboard, whatever the page layout underneath is doing
        f.style.position = 'fixed'; f.style.left = '0'; f.style.right = '0'; f.style.bottom = inset + 'px'; f.style.zIndex = '60';
        f.style.paddingBottom = '10px';
        let a = f.parentElement, bg = ''; while (a && !bg) { const c = getComputedStyle(a).backgroundColor; if (c && c !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(c)) bg = c; a = a.parentElement; }
        f.style.background = bg || (document.body.classList.contains('dark-mode') ? '#121212' : '#ffffff');
      } else {
        f.style.position = ''; f.style.left = ''; f.style.right = ''; f.style.bottom = ''; f.style.zIndex = ''; f.style.background = '';
      }
    });
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', ncLift); window.visualViewport.addEventListener('scroll', ncLift); }
  if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', ncLift);
  document.addEventListener('focusin', function(){ setTimeout(ncLift, 60); setTimeout(ncLift, 350); });
  document.addEventListener('focusout', function(){ setTimeout(ncLift, 60); setTimeout(ncLift, 350); });
})();
