try {
          if (typeof mermaid !== 'undefined') {
            mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default', fontFamily: 'inherit' });
          }
        } catch (err) {}
        let aiChatMessages = [];
        let aiChatHistoryOpen = false;

        let aiVoiceRecognition = null;
        let aiVoiceRecording = false;

        // ---- AI Class (Stittch Bot) chat history ----
        function studentFirstName(){
          const full = (typeof profileData !== 'undefined' && profileData.name) ? profileData.name.trim() : '';
          if (full) return full.split(/\s+/)[0];
          const uname = (typeof profileData !== 'undefined' && profileData.username) ? profileData.username.trim() : '';
          return uname || '';
        }

        let aiChatSessions = [];
        let aiChatSessionIdCounter = 0;

        function archiveCurrentAIChat(){
          stopAIVoiceInput();
          const hasUserMessage = aiChatMessages.some(m => m.role === 'user');
          if (hasUserMessage) {
            const session = { id: ++aiChatSessionIdCounter, messages: aiChatMessages.slice(), summary: null };
            aiChatSessions.unshift(session);
            generateAIChatSummary(session);
          }
          aiChatMessages = [];
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        async function generateAIChatSummary(session){
          const transcript = session.messages
            .filter(m => m.text || (m.attachments && m.attachments.length))
            .map(m => `${m.role === 'user' ? 'Student' : 'Stittch Bot'}: ${m.text || (m.attachments || []).map(f => f.name).join(', ')}`)
            .join('\n')
            .slice(0, 4000);
          if (!transcript.trim()) { session.summary = 'New chat'; refreshAIChatHistoryViews(); return; }
          try {
            const system = 'Summarise what this chat between a student and their AI study buddy was about, in 5 words or fewer. Describe the topic or task discussed, not who said what. No punctuation at the end, no quotation marks, no leading capital-letter labels like "Topic:".';
            const reply = await callClaude(system, transcript, 'summary');
            const clean = String(reply || '').trim().replace(/^["']|["']$/g, '').replace(/\.$/, '');
            session.summary = clean.slice(0, 60) || fallbackAIChatSummary(session);
          } catch (err) {
            session.summary = fallbackAIChatSummary(session);
          }
          refreshAIChatHistoryViews();
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        function fallbackAIChatSummary(session){
          const firstUser = session.messages.find(m => m.role === 'user');
          if (!firstUser) return 'New chat';
          if (firstUser.text) return firstUser.text.length > 40 ? firstUser.text.slice(0, 40) + '…' : firstUser.text;
          if (firstUser.attachments && firstUser.attachments.length) return `${firstUser.attachments.length} attachment${firstUser.attachments.length > 1 ? 's' : ''}`;
          return 'Chat';
        }

        function refreshAIChatHistoryViews(){
          const ov = document.getElementById('overlay');
          if (ov && !ov.classList.contains('hidden') && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'aiClass' && aiChatHistoryOpen) {
            ov.innerHTML = aiClassHTML();
            renderPendingMermaidDiagrams();
          }
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'aihistory') renderRightPanelBody();
        }

        function openClassroomNavOverlay(kind){
          if (kind === 'classAnnouncements' && currentOverlayKind !== kind) window.__nbScope = window.wsNoticeScope ? window.wsNoticeScope() : { k: 'all' };
          if (kind === 'classAnnouncements' && window.innerWidth < 1100 && typeof openNoticeBoardSheet === 'function') { openNoticeBoardSheet(); return; }
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind && currentOverlayKind !== kind) {
            openOverlayFrom(currentOverlayKind, kind);
          } else {
            openOverlay(kind);
          }
        }

        function openAIClass(){
          aiChatHistoryOpen = false;
          aiChatInputFocused = false;
          openClassroomNavOverlay('aiClass');
          openRightPanel('aihistory');
        }

        function openAIChatHistory(){
          aiChatHistoryOpen = true;
          aiHistorySearchActive = false;
          aiHistorySearchQuery = '';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
          syncAIClassKeyboardInset();
        }

        function closeAIChatHistory(){
          aiChatHistoryOpen = false;
          aiHistorySearchActive = false;
          aiHistorySearchQuery = '';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
          syncAIClassKeyboardInset();
        }

        function clearAIChat(){
          aiChatMessages = [];
          aiChatHistoryOpen = false;
          aiHistoryPanelView = 'history';
          const ov = document.getElementById('overlay');
          if (ov && ov.classList.contains('hidden') === false) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
          syncAIClassKeyboardInset();
          if (rightPanelMode === 'aihistory') renderRightPanelBody();
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        function openAIChatSession(id){
          archiveCurrentAIChat();
          const idx = aiChatSessions.findIndex(s => s.id === id);
          if (idx === -1) return;
          const session = aiChatSessions.splice(idx, 1)[0];
          aiChatMessages = session.messages.slice();
          aiChatHistoryOpen = false;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
          syncAIClassKeyboardInset();
          if (rightPanelMode === 'aihistory') renderRightPanelBody();
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        function startNewAIChat(){
          archiveCurrentAIChat();
          aiChatHistoryOpen = false;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
          syncAIClassKeyboardInset();
          if (typeof startAIRobotAnimation === 'function') startAIRobotAnimation();
          if (rightPanelMode === 'aihistory') renderRightPanelBody();
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        function aiSessionPreview(session){
          if (session.summary) return session.summary;
          return fallbackAIChatSummary(session);
        }

        let aiHistorySearchActive = false;
        let aiHistorySearchQuery = '';

        function activateAIHistorySearch(){
          aiHistorySearchActive = true;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
          const inp = document.getElementById('ai-history-search-input');
          if (inp) inp.focus();
        }

        function deactivateAIHistorySearch(){
          aiHistorySearchActive = false;
          aiHistorySearchQuery = '';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = aiClassHTML();
          renderPendingMermaidDiagrams();
        }

        function onAIHistorySearchInput(val){
          aiHistorySearchQuery = val;
          const rows = document.getElementById('ai-history-rows');
          if (rows) rows.innerHTML = aiHistoryRowsHTML();
        }

        function aiHistoryRowsHTML(){
          const q = aiHistorySearchQuery.trim().toLowerCase();
          const sessions = q ? aiChatSessions.filter(s => aiSessionPreview(s).toLowerCase().includes(q)) : aiChatSessions;
          if (!sessions.length) {
            return `<div class="text-center text-gray-400 text-sm py-10 px-3">${q ? `No conversations matching "${escapeHtml(aiHistorySearchQuery)}".` : 'No past conversations yet.'}</div>`;
          }
          return sessions.map(s => `
              <button onclick="openAIChatSession(${s.id})" class="w-full text-left px-3 py-3 rounded-xl text-sm text-gray-700 truncate menu-item-pill">${escapeHtml(aiSessionPreview(s))}</button>`
          ).join('');
        }

        function aiChatHistoryDrawerHTML(){
          if (!aiChatHistoryOpen) return '';
          return `
            <div onclick="closeAIChatHistory()" class="ai-history-drawer-backdrop"></div>
            <div class="ai-history-drawer">
              <div class="flex items-center justify-between px-4 flex-shrink-0" style="padding-top:var(--top-safe-pad);padding-bottom:14px;">
                ${aiHistorySearchActive ? `
                  <div class="flex-1 flex items-center gap-2.5 bg-gray-100 text-gray-500 rounded-full px-4 py-2 text-sm">
                    ${Icon('search','w-4 h-4')}
                    <input id="ai-history-search-input" type="text" value="${escapeHtml(aiHistorySearchQuery)}" oninput="onAIHistorySearchInput(this.value)" placeholder="Search chat history..." class="flex-1 min-w-0 bg-transparent outline-none text-gray-800" autocomplete="off">
                  </div>
                  <button onclick="deactivateAIHistorySearch()" class="w-8 h-8 flex items-center justify-center flex-shrink-0 ml-1">${Icon('close','w-4 h-4')}</button>
                ` : `
                  <h1 class="text-lg font-bold font-display grad-text">Chat History</h1>
                  <div class="flex items-center gap-1">
                    <button onclick="activateAIHistorySearch()" title="Search chat history" class="w-8 h-8 flex items-center justify-center flex-shrink-0 text-gray-400">${Icon('search','w-4 h-4')}</button>
                    <button onclick="closeAIChatHistory()" class="w-8 h-8 flex items-center justify-center flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                  </div>
                `}
              </div>
              <div class="px-3 pb-2 flex-shrink-0">
                <button onclick="startNewAIChat()" class="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold" style="background:rgba(30,144,255,0.10);color:${NAVY};">${Icon('plus','w-4 h-4')} New chat</button>
              </div>
              <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 pb-1 flex-shrink-0">Recents</div>
              <div id="ai-history-rows" class="flex-1 overflow-y-auto px-3 pb-4 no-scrollbar">${aiHistoryRowsHTML()}</div>
            </div>`;
        }

        let aiHistoryPanelView = 'history';

        function setAIHistoryPanelView(view){
          aiHistoryPanelView = view;
          renderRightPanelBody();
        }

        function rightPanelAIHistoryActionsHTML(){
          const activeStyle = `color:#1e90ff;`;
          const inactiveStyle = `color:#9ca3af;`;
          return `
            <div class="flex items-center gap-1">
              <button onclick="setAIHistoryPanelView('history')" title="Chat history" class="w-7 h-7 rounded-lg flex items-center justify-center" style="${aiHistoryPanelView === 'history' ? activeStyle : inactiveStyle}">${Icon('comment','w-4 h-4')}</button>
              <button onclick="setAIHistoryPanelView('delete')" title="Delete chat" class="w-7 h-7 rounded-lg flex items-center justify-center" style="${aiHistoryPanelView === 'delete' ? activeStyle : inactiveStyle}">${Icon('trash','w-4 h-4')}</button>
            </div>`;
        }

        function rightPanelAIHistoryHTML(){
          if (aiHistoryPanelView === 'delete') {
            return `
              <div class="p-5 flex flex-col items-center text-center">
                <div class="sheet-top-icon w-12 h-12 rounded-full flex items-center justify-center mb-3" style="background:#fef2f2;color:#dc2626;">${Icon('trash','w-5 h-5')}</div>
                <div class="font-semibold text-sm mb-1.5">Clear this chat?</div>
                <div class="text-xs text-gray-500 mb-4">This deletes your whole conversation with Stittch Bot. This can't be undone.</div>
                <button onclick="clearAIChat()" class="w-full bg-red-500 text-white font-semibold text-sm py-2.5 rounded-2xl mb-2">Clear chat</button>
                <button onclick="setAIHistoryPanelView('history')" class="w-full bg-gray-100 text-gray-700 font-medium text-sm py-2.5 rounded-2xl">Cancel</button>
              </div>`;
          }
          const rows = aiChatSessions.length ? aiChatSessions.map(s => `
              <button onclick="openAIChatSession(${s.id})" class="w-full text-left py-3.5 border-b border-gray-100 text-sm text-gray-700 truncate">${escapeHtml(aiSessionPreview(s))}</button>`
          ).join('') : `<div class="text-gray-400 text-sm text-center py-10">No past conversations yet.</div>`;
          return `<div class="p-5">${rows}</div>`;
        }

        // ---- AI chat screen render + file attachments ----
        function aiClassHTML(){
          return `
            <div class="flex-1 relative overflow-hidden">
              <div class="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-5 pointer-events-none" style="padding-top:var(--top-safe-pad);">
                <div class="ai-header-pill-group pointer-events-auto">
                  <button onclick="closeOverlay()" title="Back" class="ai-header-pill-btn">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                  <div class="ai-header-pill-divider"></div>
                  <button onclick="openAIChatHistory()" title="Chat history" class="ai-header-pill-btn">${gradIcon(IconBold('dashes','w-5 h-5'))}</button>
                </div>
                <button onclick="startNewAIChat()" title="New chat" class="ai-header-pill pointer-events-auto">${gradIcon(IconBold('plus','w-5 h-5'))}</button>
              </div>
              <div id="ai-chat-log" class="absolute inset-0 overflow-y-auto p-5 flex flex-col gap-4" style="padding-top:76px;">
                ${aiChatLogHTML()}
              </div>
            </div>
            <div id="ai-attach-strip" class="flex-shrink-0">${aiAttachStripHTML()}</div>
            <div id="ai-composer-wrap" class="flex-shrink-0 px-3 pt-2 convo-composer-anim" style="padding-bottom:20px;">
              <input type="file" id="ai-file-input" accept="image/*,video/*,.pdf,.ppt,.pptx" multiple class="hidden" onchange="handleAIFileSelect(event)">
              <input type="file" id="ai-photo-input" accept="image/*" multiple class="hidden" onchange="handleAIFileSelect(event)">
              <div class="wa-row">
                <div class="wa-pill convo-composer-pill">
                  <button onclick="document.getElementById('ai-file-input').click()" title="Attach images, PDFs, or PPTX" class="wa-pill-icon" style="color:#6b7280;">${Icon('clip','w-5 h-5')}</button>
                  <button onclick="document.getElementById('ai-photo-input').click()" title="Upload photos" aria-label="Upload photos" class="wa-pill-icon" style="color:#6b7280;">${Icon('camera','w-5 h-5')}</button>
                  <textarea id="ai-chat-input" rows="1" placeholder="Ask Stittch Bot anything..." onkeydown="handleAIChatInputKeydown(event)" oninput="autoGrowAIChatInput(this)" onfocus="handleAIChatInputFocus()" onblur="handleAIChatInputBlur()" class="wa-textarea" style="max-height:120px; overflow-y:auto;"></textarea>
                </div>
                <button id="ai-mic-btn" data-mode="mic" onclick="aiMainAction()" title="Ask by voice" class="wa-main-btn">${Icon('mic','w-6 h-6')}</button>
              </div>
            </div>
            ${aiChatHistoryDrawerHTML()}`;
        }

        let pendingAIAttachments = [];

        function aiFileIcon(type){
          if (type && type.startsWith('image/')) return 'camera';
          return 'file';
        }

        function aiAttachStripHTML(){
          setTimeout(aiMainSync, 0);
          if (!pendingAIAttachments.length) return '';
          return `
            <div class="px-4 pt-3 flex gap-2 flex-wrap">
              ${pendingAIAttachments.map((f,i) => f.previewUrl ? `
                <div class="relative overflow-hidden flex-shrink-0" style="width:3.5rem;height:3.5rem;border-radius:0.75rem;background:${NAVY};">
                  ${f.type && f.type.startsWith('video/')
                    ? `<video src="${f.previewUrl}" muted playsinline preload="metadata" class="absolute inset-0 w-full h-full object-cover block"></video>`
                    : `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" onclick="openAIPendingGallery(${i})" class="absolute inset-0 w-full h-full object-cover block cursor-pointer" />`}
                  <button onclick="removeAIAttachment(${i})" class="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white rounded-full flex items-center justify-center text-gray-500 shadow">${Icon('close','w-3 h-3')}</button>
                </div>` : `
                <div class="flex items-center gap-1.5 bg-gray-100 rounded-full pl-1 pr-2 py-1 text-xs text-gray-700">
                  <div class="w-6 h-6 bg-white rounded-full flex items-center justify-center text-[${NAVY}] flex-shrink-0">${Icon(aiFileIcon(f.type),'w-3.5 h-3.5')}</div>
                  <span class="max-w-[120px] truncate">${escapeHtml(f.name)}</span>
                  <button onclick="removeAIAttachment(${i})" class="text-gray-400 flex-shrink-0">${Icon('close','w-3 h-3')}</button>
                </div>`).join('')}
            </div>`;
        }

        // Tap a photo waiting to be sent: swipe through all the photos in the tray
        function openAIPendingGallery(index){
          if (typeof stitchGalleryRegister !== 'function') return;
          const imgs = [], map = {};
          pendingAIAttachments.forEach((f, i) => {
            if (f.previewUrl && !(f.type && f.type.startsWith('video/'))) { map[i] = imgs.length; imgs.push({ src: f.previewUrl, name: f.name }); }
          });
          if (!imgs.length) return;
          openImageGallery(stitchGalleryRegister(imgs), map[index] || 0);
        }

        function handleAIFileSelect(event){
          const files = Array.from(event.target.files || []);
          const allowed = /image\/.*|video\/.*|application\/pdf|.*presentation.*|.*powerpoint.*/;
          files.forEach(f => {
            const okType = allowed.test(f.type) || /\.(pdf|pptx?|jpe?g|png|gif|webp|mp4|mov|webm)$/i.test(f.name);
            if (okType) {
              if (f.type && (f.type.startsWith('image/') || f.type.startsWith('video/'))) f.previewUrl = URL.createObjectURL(f);
              pendingAIAttachments.push(f); 
            }
          });
          event.target.value = '';
          const strip = document.getElementById('ai-attach-strip');
          if (strip) strip.innerHTML = aiAttachStripHTML();
        }

        // Image/video attachments start out as blob: preview URLs (fast, local-only)
        const AI_CHAT_MEDIA_BUCKET = 'ai-chat-media';

        async function uploadAIChatAttachmentToStorage(f){
          const sb = (typeof getSupabaseClient === 'function') ? getSupabaseClient() : null;
          if (!sb) return null;
          try {
            const user = (typeof getCachedAuthUser === 'function') ? await getCachedAuthUser() : null;
            if (!user) return null;
            const dotIdx = f.name ? f.name.lastIndexOf('.') : -1;
            const ext = dotIdx > -1 ? f.name.slice(dotIdx + 1) : ((f.type && f.type.split('/')[1]) || 'dat');
            const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
            const { error } = await sb.storage.from(AI_CHAT_MEDIA_BUCKET).upload(path, f, { contentType: f.type || 'application/octet-stream' });
            if (error) { console.warn('AI chat attachment upload failed:', error.message); return null; }
            const { data } = sb.storage.from(AI_CHAT_MEDIA_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) || null;
          } catch (err) {
            console.warn('AI chat attachment upload threw an error:', err);
            return null;
          }
        }

        // ---- Private ai-chat-media support ----
        const AI_CHAT_MEDIA_URL_MARK = '/storage/v1/object/public/ai-chat-media/';
        const aiChatMediaSignedCache = new Map(); // path -> { url, exp }

        function aiChatMediaPathFromUrl(u){
          if (typeof u !== 'string') return null;
          const i = u.indexOf(AI_CHAT_MEDIA_URL_MARK);
          if (i < 0) return null;
          try { return decodeURIComponent(u.slice(i + AI_CHAT_MEDIA_URL_MARK.length).split('?')[0]); }
          catch (e) { return null; }
        }

        async function signAIChatMediaUrl(u){
          const path = aiChatMediaPathFromUrl(u);
          if (!path) return null;
          const hit = aiChatMediaSignedCache.get(path);
          if (hit && hit.exp > Date.now() + 60000) return hit.url;
          const sb = (typeof getSupabaseClient === 'function') ? getSupabaseClient() : null;
          if (!sb) return null;
          try {
            const { data, error } = await sb.storage.from(AI_CHAT_MEDIA_BUCKET).createSignedUrl(path, 3600);
            if (error || !data || !data.signedUrl) return null;
            aiChatMediaSignedCache.set(path, { url: data.signedUrl, exp: Date.now() + 3600 * 1000 });
            return data.signedUrl;
          } catch (e) { return null; }
        }

        function fixAIChatMediaEl(el){
          if (!el || el.nodeType !== 1) return;
          const nodes = (el.matches && el.matches('img[src],video[src]')) ? [el] : [];
          if (el.querySelectorAll) el.querySelectorAll('img[src],video[src]').forEach(n => nodes.push(n));
          nodes.forEach(n => {
            const src = n.getAttribute('src');
            if (!aiChatMediaPathFromUrl(src)) return;
            signAIChatMediaUrl(src).then(signed => { if (signed && n.getAttribute('src') === src) n.setAttribute('src', signed); });
          });
        }

        (function startAIChatMediaSigner(){
          if (window.__aiChatMediaSigner || typeof MutationObserver === 'undefined') return;
          window.__aiChatMediaSigner = true;
          const start = () => {
            fixAIChatMediaEl(document.body);
            new MutationObserver(muts => {
              muts.forEach(m => {
                if (m.type === 'attributes') fixAIChatMediaEl(m.target);
                else m.addedNodes.forEach(fixAIChatMediaEl);
              });
            }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
          };
          if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
        })();

        function persistAIChatAttachments(attachments){
          const mediaFiles = (attachments || []).filter(f => f && f.previewUrl);
          if (!mediaFiles.length) return;
          Promise.all(mediaFiles.map(f => uploadAIChatAttachmentToStorage(f).then(url => ({ f, url })))).then(results => {
            let changed = false;
            results.forEach(({ f, url }) => {
              if (!url) return;
              const oldBlobUrl = f.previewUrl;
              f.previewUrl = url;
              f.url = url;
              if (typeof oldBlobUrl === 'string' && oldBlobUrl.indexOf('blob:') === 0) URL.revokeObjectURL(oldBlobUrl);
              changed = true;
            });
            if (changed) {
              refreshAIChatLog();
              if (typeof queueSaveUserState === 'function') queueSaveUserState();
            }
          });
        }

        function removeAIAttachment(i){
          const f = pendingAIAttachments[i];
          if (f && f.previewUrl) URL.revokeObjectURL(f.previewUrl);
          pendingAIAttachments.splice(i, 1);
          const strip = document.getElementById('ai-attach-strip');
          if (strip) strip.innerHTML = aiAttachStripHTML();
        }

        function handleAIChatInputKeydown(event){
          const isTouchDevice = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
          if (isTouchDevice) return;
          if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
            sendAIMessage();
          }
        }

        let aiChatInputFocused = false;

        function syncAIClassKeyboardInset(){
          const ov = document.getElementById('overlay');
          if (!ov || ov.classList.contains('hidden')) return;
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind !== 'aiClass') return;
          const composerWrap = document.getElementById('ai-composer-wrap');
          const classroomNavEl = document.getElementById('classroom-nav');
          // History drawer open: the task bar stays hidden and the page runs to the bottom edge
          if (aiChatHistoryOpen && !aiChatInputFocused) {
            if (classroomNavEl) classroomNavEl.style.display = 'none';
            ov.style.bottom = '0';
            return;
          }
          if (!aiChatInputFocused && classroomNavEl) classroomNavEl.style.display = '';
          const navH = typeof activeNavBarHeight === 'function' ? activeNavBarHeight() : 0;
          if (typeof setConvoKbFiller === 'function') setConvoKbFiller(!!aiChatInputFocused);
          if (!aiChatInputFocused) {
            ov.style.bottom = navH + 'px';
            if (composerWrap) composerWrap.style.paddingBottom = '20px';
            return;
          }
          const keyboardInset = getKeyboardInset(true);
          ov.style.bottom = keyboardInset + 'px';
          if (composerWrap) composerWrap.style.paddingBottom = '10px';
          if (classroomNavEl) classroomNavEl.style.display = 'none';
        }
        let aiClassInsetRAF = null;
        function scheduleAIClassKeyboardInsetSync(){
          if (aiClassInsetRAF !== null) return;
          aiClassInsetRAF = requestAnimationFrame(() => {
            aiClassInsetRAF = null;
            syncAIClassKeyboardInset();
          });
        }
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', scheduleAIClassKeyboardInsetSync);
          window.visualViewport.addEventListener('scroll', scheduleAIClassKeyboardInsetSync);
        }
        if (navigator.virtualKeyboard) {
          navigator.virtualKeyboard.addEventListener('geometrychange', scheduleAIClassKeyboardInsetSync);
        }

        function handleAIChatInputFocus(){
          aiChatInputFocused = true;
          syncAIClassKeyboardInset();
          // Re-check as the keyboard settles so the input row (send / mic) lands right above it.
          [120, 300, 600].forEach(ms => setTimeout(() => { if (aiChatInputFocused) syncAIClassKeyboardInset(); }, ms));
          hideAIRobot();
        }

        function handleAIChatInputBlur(){
          aiChatInputFocused = false;
          setTimeout(syncAIClassKeyboardInset, 60);
          const inputEl = document.getElementById('ai-chat-input');
          if (!inputEl || !inputEl.value.trim()) showAIRobot();
        }

        function autoGrowAIChatInput(el){
          el.style.height = 'auto';
          el.style.height = el.scrollHeight + 'px';
          aiMainSync();
        }

        // One round button: mic while the box is empty, send once you type or attach something
        function aiMainHasContent(){
          const i = document.getElementById('ai-chat-input');
          return !!((i && i.value.trim()) || (typeof pendingAIAttachments !== 'undefined' && pendingAIAttachments.length));
        }
        function aiMainSync(){
          const b = document.getElementById('ai-mic-btn');
          if (!b) return;
          const has = aiMainHasContent();
          const mode = has ? 'send' : 'mic';
          if (b.dataset.mode === mode) return;
          b.dataset.mode = mode;
          b.innerHTML = Icon(has ? 'send' : 'mic', 'w-6 h-6');
          b.title = has ? 'Send' : 'Ask by voice';
        }
        function aiMainAction(){
          if (aiMainHasContent()) sendAIMessage(); else toggleAIVoiceInput();
          setTimeout(aiMainSync, 0);
        }

        function resetAIChatInputHeight(){
          const inputEl = document.getElementById('ai-chat-input');
          if (inputEl) inputEl.style.height = 'auto';
          aiMainSync();
        }

        const AI_ROBOT_POSES = [
          { id: 'point', src: 'assets/stitch-robot-point.png' },
          { id: 'wave-open', src: 'assets/stitch-robot-wave-open.png' },
          { id: 'wave-fingers', src: 'assets/stitch-robot-wave-fingers.png' },
          { id: 'cheer-fist', src: 'assets/stitch-robot-cheer-fist.png' },
        ];

        const AI_ROBOT_POSE_KEY = 'stitch-ai-robot-pose';
        let _aiRobotPoseFallback = null;

        // ---- Stittch Bot avatar/pose + input keyboard handling ----
        function _aiRobotPoseStorage(){
          try { return isInstalledApp() ? window.localStorage : window.sessionStorage; }
          catch (e) { return null; }
        }

        function currentAIRobotPose(){
          const store = _aiRobotPoseStorage();
          let id = null;
          try { id = store && store.getItem(AI_ROBOT_POSE_KEY); } catch (e) {}
          id = id || _aiRobotPoseFallback;
          const found = AI_ROBOT_POSES.find(p => p.id === id);
          return found || AI_ROBOT_POSES[0];
        }

        function rollAIRobotPoseForNewLogin(){
          const pose = AI_ROBOT_POSES[Math.floor(Math.random() * AI_ROBOT_POSES.length)];
          _aiRobotPoseFallback = pose.id;
          const store = _aiRobotPoseStorage();
          try { if (store) store.setItem(AI_ROBOT_POSE_KEY, pose.id); } catch (e) {}
          return pose;
        }

        function aiRobotRandomPoseSrc(){
          return currentAIRobotPose().src;
        }

        function preloadAppImageAssets(){
          const srcs = [
            ...AI_ROBOT_POSES.map(p => p.src),
          ];
          srcs.forEach(src => { const img = new Image(); img.src = src; });
        }

        function hideAIRobot(){
          const container = document.getElementById('ai-robot-container');
          if (container) container.classList.add('ai-robot-hidden');
        }

        function showAIRobot(){
          const container = document.getElementById('ai-robot-container');
          if (container) container.classList.remove('ai-robot-hidden');
        }

        let aiEditingMessageId = null;

        // ---- AI chat log rendering + rich text formatting ----
        function aiChatLogHTML(){
          if (!aiChatMessages.length) return aiChatEmptyStateHTML();
          const bubbles = aiChatMessages.map((m, i) => m.role === 'bot' ? aiBotBubble(m.text, i, m.promptLimit, m.image, m.mediaType) : aiUserBubble(m.text, m.attachments, i, i === aiEditingMessageId, m.voice)).join('');
          return bubbles;
        }

        function aiChatEmptyStateHTML(){
          return `
            <div class="h-full min-h-full flex flex-col items-center justify-center text-center px-8">
              <div id="ai-robot-container" class="ai-robot-container"></div>
            </div>`;
        }

        function refreshAIChatLog(scrollToBottom){
          const log = document.getElementById('ai-chat-log');
          if (log) {
            log.innerHTML = aiChatLogHTML();
            if (scrollToBottom) log.scrollTop = log.scrollHeight;
            renderPendingMermaidDiagrams();
          }
          if (rightPanelMode === 'aihistory') renderRightPanelBody();
        }

        let aiMermaidIdCounter = 0;
        function formatAIText(raw){
          if (!raw) return '';
          let text = String(raw);

          const mermaidBlocks = [];
          text = text.replace(/```mermaid\s*([\s\S]*?)```/g, (_, code) => {
            const id = 'ai-mermaid-' + (++aiMermaidIdCounter);
            mermaidBlocks.push(`<div class="ai-mermaid-diagram my-2 rounded-xl overflow-x-auto bg-white p-2" id="${id}">${escapeHtml(code.trim())}</div>`);
            return `@@MERMAID${mermaidBlocks.length - 1}@@`;
          });

          const graphBlocks = [];
          text = text.replace(/```graph\s*([\s\S]*?)```/g, (_, spec) => {
            graphBlocks.push(renderGraphBlock(spec));
            return `@@GRAPH${graphBlocks.length - 1}@@`;
          });

          const mathBlocks = [];
          const renderMath = (expr, displayMode) => {
            let html;
            try {
              html = (typeof katex !== 'undefined')
                ? katex.renderToString(expr, { throwOnError: false, displayMode })
                : escapeHtml(displayMode ? `$$${expr}$$` : `$${expr}$`);
            } catch (err) {
              html = escapeHtml(displayMode ? `$$${expr}$$` : `$${expr}$`);
            }
            mathBlocks.push(html);
            return `@@MATH${mathBlocks.length - 1}@@`;
          };
          text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => renderMath(expr.trim(), true));
          text = text.replace(/\$([^\$\n]+?)\$/g, (_, expr) => renderMath(expr.trim(), false));

          text = text.replace(/\$\$/g, '');
          if ((text.match(/\$/g) || []).length % 2 === 1) {
            text = text.replace(/\$([^\$]*)$/, '$1');
          }

          const withBold = text.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
          const cleaned = withBold.replace(/\*\*/g, '');

          const tableBlocks = [];
          const cleanedLines = cleaned.split(/\n/);
          const linesWithTables = [];
          for (let i = 0; i < cleanedLines.length; i++) {
            const line = cleanedLines[i];
            const next = cleanedLines[i + 1];
            const looksLikeHeader = /\|/.test(line) && line.trim().length;
            const looksLikeSeparator = next !== undefined && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(next);
            if (looksLikeHeader && looksLikeSeparator) {
              const tableRows = [line, next];
              let j = i + 2;
              while (j < cleanedLines.length && /\|/.test(cleanedLines[j]) && cleanedLines[j].trim().length) {
                tableRows.push(cleanedLines[j]);
                j++;
              }
              tableBlocks.push(renderMarkdownTableBlock(tableRows));
              linesWithTables.push(`@@TABLE${tableBlocks.length - 1}@@`);
              i = j - 1;
            } else {
              linesWithTables.push(line);
            }
          }
          const lines = linesWithTables;
          let html = '';
          let listBuffer = [];
          let listType = null; 
          const flushList = () => {
            if (!listBuffer.length) { listType = null; return; }
            const tag = listType === 'ol' ? 'ol' : 'ul';
            const cls = listType === 'ol' ? 'list-decimal' : 'list-disc';
            html += `<${tag} class="${cls} pl-5 my-1.5 space-y-1">${listBuffer.map(li => `<li>${li}</li>`).join('')}</${tag}>`;
            listBuffer = [];
            listType = null;
          };
          lines.forEach(line => {
            const trimmed = line.trim();
            const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
            const numberMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);
            if (bulletMatch) {
              if (listType && listType !== 'ul') flushList();
              listType = 'ul';
              listBuffer.push(bulletMatch[1]);
            } else if (numberMatch) {
              if (listType && listType !== 'ol') flushList();
              listType = 'ol';
              listBuffer.push(numberMatch[1]);
            } else {
              flushList();
              if (trimmed === '') html += '<div class="h-2"></div>';
              else html += `<div>${line}</div>`;
            }
          });
          flushList();

          // Tables get rendered into HTML and spliced back in via @@TABLE#@@ *before* the
          // math/mermaid/graph placeholders are resolved below, so a table cell containing
          html = html.replace(/@@TABLE(\d+)@@/g, (_, i) => tableBlocks[Number(i)] || '');
          html = html.replace(/@@MATH(\d+)@@/g, (_, i) => mathBlocks[Number(i)] || '');
          html = html.replace(/@@MERMAID(\d+)@@/g, (_, i) => mermaidBlocks[Number(i)] || '');
          html = html.replace(/@@GRAPH(\d+)@@/g, (_, i) => graphBlocks[Number(i)] || '');
          return html;
        }

        // Parses one markdown table row ("| a | b |" or "a | b") into cells.
        function parseMarkdownTableRow(row){
          let r = row.trim();
          if (r.startsWith('|')) r = r.slice(1);
          if (r.endsWith('|')) r = r.slice(0, -1);
          return r.split('|').map(c => c.trim());
        }

        // Renders a block of raw markdown table lines (header, separator, data rows...) as a real
        // HTML table, styled to match the other AI-drawn tables (renderMatrixBlock) so it looks
        function renderMarkdownTableBlock(tableLines){
          try {
            const header = parseMarkdownTableRow(tableLines[0]);
            const sepCells = parseMarkdownTableRow(tableLines[1]);
            const aligns = sepCells.map(c => {
              const left = c.startsWith(':'), right = c.endsWith(':');
              if (left && right) return 'center';
              if (right) return 'right';
              if (left) return 'left';
              return null;
            });
            const bodyRows = tableLines.slice(2).map(parseMarkdownTableRow).filter(cells => cells.some(c => c !== ''));
            let table = '<table style="border-collapse:collapse;width:100%;font-size:12.5px;">';
            table += '<tr>';
            header.forEach((h, i) => {
              const align = aligns[i] ? `text-align:${aligns[i]};` : '';
              table += `<th style="border:1px solid rgba(10,37,64,0.12);background:rgba(10,37,64,0.03);padding:6px 8px;color:${NAVY};font-weight:600;white-space:nowrap;${align}">${h}</th>`;
            });
            table += '</tr>';
            bodyRows.forEach(cells => {
              table += '<tr>';
              header.forEach((_, i) => {
                const align = aligns[i] ? `text-align:${aligns[i]};` : '';
                const val = cells[i] !== undefined ? cells[i] : '';
                table += `<td style="border:1px solid rgba(10,37,64,0.12);padding:6px 8px;${align}">${val}</td>`;
              });
              table += '</tr>';
            });
            table += '</table>';
            return `<div class="my-2 rounded-xl bg-white p-2 overflow-x-auto" style="border:1px solid rgba(10,37,64,0.06);">${table}</div>`;
          } catch (err) {
            return tableLines.map(l => escapeHtml(l)).join('<br>');
          }
        }

        const GRAPH_COLORS = ['#1E90FF', '#E4572E', '#2EA043', '#8E44AD', '#F4A100'];
        // ---- AI-generated charts/graphs/tables in chat ----
        function graphNiceStep(range){
          if (!(range > 0)) return 1;
          const rough = range / 8;
          const mag = Math.pow(10, Math.floor(Math.log10(rough)));
          const norm = rough / mag;
          const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
          return step * mag;
        }
        function renderGraphBlock(rawSpec){
          try {
            const spec = JSON.parse(rawSpec);
            if (spec.type === 'matrix') return renderMatrixBlock(spec);
            if (spec.type === 'bar') return renderBarBlock(spec);
            const elements = Array.isArray(spec.elements) ? spec.elements : [];

            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            const seen = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; };
            elements.forEach(el => {
              if (el.type === 'curve' || el.type === 'polygon') (el.points || []).forEach(p => seen(p[0], p[1]));
              else if (el.type === 'line') { seen(el.from[0], el.from[1]); seen(el.to[0], el.to[1]); }
              else if (el.type === 'circle') { seen(el.center[0] - el.radius, el.center[1] - el.radius); seen(el.center[0] + el.radius, el.center[1] + el.radius); }
              else if (el.type === 'point' || el.type === 'label') seen(el.at[0], el.at[1]);
            });
            if (!isFinite(minX)) { minX = -10; maxX = 10; minY = -10; maxY = 10; }

            let [xmin, xmax] = Array.isArray(spec.xRange) ? spec.xRange : [minX, maxX];
            let [ymin, ymax] = Array.isArray(spec.yRange) ? spec.yRange : [minY, maxY];
            if (!(xmax > xmin)) { xmin -= 1; xmax += 1; }
            if (!(ymax > ymin)) { ymin -= 1; ymax += 1; }
            const padX = (xmax - xmin) * 0.1, padY = (ymax - ymin) * 0.1;
            xmin -= padX; xmax += padX; ymin -= padY; ymax += padY;

            const rangeX = xmax - xmin, rangeY = ymax - ymin;
            const MAX_PX = 240;
            const ppu = MAX_PX / Math.max(rangeX, rangeY); 
            const chartW = rangeX * ppu, chartH = rangeY * ppu;
            const pad = 26; 
            const svgW = chartW + pad * 2, svgH = chartH + pad * 2;
            const toPx = (x, y) => [pad + (x - xmin) * ppu, pad + (ymax - y) * ppu];

            let svg = '';
            const stepX = graphNiceStep(rangeX), stepY = graphNiceStep(rangeY);
            if (spec.grid !== false) {
              svg += '<g stroke="rgba(10,37,64,0.08)" stroke-width="1">';
              for (let gx = Math.ceil(xmin / stepX) * stepX; gx <= xmax; gx += stepX) {
                const [px] = toPx(gx, 0);
                svg += `<line x1="${px.toFixed(1)}" y1="${pad}" x2="${px.toFixed(1)}" y2="${(pad + chartH).toFixed(1)}"/>`;
              }
              for (let gy = Math.ceil(ymin / stepY) * stepY; gy <= ymax; gy += stepY) {
                const [, py] = toPx(0, gy);
                svg += `<line x1="${pad}" y1="${py.toFixed(1)}" x2="${(pad + chartW).toFixed(1)}" y2="${py.toFixed(1)}"/>`;
              }
              svg += '</g>';
            }
            svg += '<g stroke="rgba(10,37,64,0.45)" stroke-width="1.5">';
            if (ymin <= 0 && ymax >= 0) { const [, py] = toPx(0, 0); svg += `<line x1="${pad}" y1="${py.toFixed(1)}" x2="${(pad + chartW).toFixed(1)}" y2="${py.toFixed(1)}"/>`; }
            if (xmin <= 0 && xmax >= 0) { const [px] = toPx(0, 0); svg += `<line x1="${px.toFixed(1)}" y1="${pad}" x2="${px.toFixed(1)}" y2="${(pad + chartH).toFixed(1)}"/>`; }
            svg += '</g>';
            svg += '<g font-size="8.5" fill="rgba(10,37,64,0.55)" font-family="sans-serif">';
            if (ymin <= 0 && ymax >= 0) {
              for (let gx = Math.ceil(xmin / stepX) * stepX; gx <= xmax; gx += stepX) {
                if (Math.abs(gx) < stepX / 1000) continue;
                const [px, py0] = toPx(gx, 0);
                svg += `<text x="${px.toFixed(1)}" y="${(py0 + 11).toFixed(1)}" text-anchor="middle">${Number(gx.toFixed(4))}</text>`;
              }
            }
            if (xmin <= 0 && xmax >= 0) {
              for (let gy = Math.ceil(ymin / stepY) * stepY; gy <= ymax; gy += stepY) {
                if (Math.abs(gy) < stepY / 1000) continue;
                const [px0, py] = toPx(0, gy);
                svg += `<text x="${(px0 - 4).toFixed(1)}" y="${(py + 3).toFixed(1)}" text-anchor="end">${Number(gy.toFixed(4))}</text>`;
              }
            }
            svg += '</g>';

            let colorI = 0;
            const legend = [];
            elements.forEach(el => {
              const color = el.color || GRAPH_COLORS[colorI++ % GRAPH_COLORS.length];
              if (el.label && (el.type === 'curve' || el.type === 'polygon' || el.type === 'circle')) legend.push({ color, label: el.label });
              if (el.type === 'curve') {
                const d = (el.points || []).map((p, i) => `${i === 0 ? 'M' : 'L'}${toPx(p[0], p[1]).map(n => n.toFixed(1)).join(',')}`).join(' ');
                svg += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.25"/>`;
              } else if (el.type === 'line') {
                const [x1, y1] = toPx(el.from[0], el.from[1]), [x2, y2] = toPx(el.to[0], el.to[1]);
                svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="2"${el.dashed ? ' stroke-dasharray="5,4"' : ''}/>`;
              } else if (el.type === 'circle') {
                const [cx, cy] = toPx(el.center[0], el.center[1]);
                svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(el.radius * ppu).toFixed(1)}" fill="${el.fill ? color + '33' : 'none'}" stroke="${color}" stroke-width="2"/>`;
              } else if (el.type === 'polygon') {
                const pts = (el.points || []).map(p => toPx(p[0], p[1]).map(n => n.toFixed(1)).join(',')).join(' ');
                svg += `<polygon points="${pts}" fill="${el.fill ? color + '33' : 'none'}" stroke="${color}" stroke-width="2"/>`;
              } else if (el.type === 'point') {
                const [px, py] = toPx(el.at[0], el.at[1]);
                svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.5" fill="${color}"/>`;
                if (el.label) svg += `<text x="${(px + 6).toFixed(1)}" y="${(py - 6).toFixed(1)}" font-size="10.5" font-family="sans-serif" fill="${NAVY}">${escapeHtml(String(el.label))}</text>`;
              } else if (el.type === 'label') {
                const [px, py] = toPx(el.at[0], el.at[1]);
                svg += `<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" font-size="10.5" font-family="sans-serif" fill="${NAVY}">${escapeHtml(String(el.text || ''))}</text>`;
              }
            });

            const legendHTML = legend.length ? `
              <div class="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 px-0.5">
                ${legend.map(l => `<span class="inline-flex items-center gap-1 text-[11px] text-gray-500"><span style="width:9px;height:9px;border-radius:9999px;background:${l.color};display:inline-block;"></span>${escapeHtml(l.label)}</span>`).join('')}
              </div>` : '';
            const titleHTML = spec.title ? `<div class="text-[12px] font-semibold text-gray-500 mb-1 px-0.5">${escapeHtml(String(spec.title))}</div>` : '';
            return `
              <div class="ai-graph-plot my-2 rounded-xl bg-white p-3">
                ${titleHTML}
                <svg viewBox="0 0 ${svgW.toFixed(1)} ${svgH.toFixed(1)}" width="100%" style="max-width:280px;display:block;margin:0 auto;">${svg}</svg>
                ${legendHTML}
              </div>`;
          } catch (err) {
            return `<div class="ai-graph-plot my-2 rounded-xl bg-white p-3 text-[13px] text-gray-400">Couldn't draw that graph.</div>`;
          }
        }

        function renderMatrixBlock(spec){
          try {
            const rows = Array.isArray(spec.rows) ? spec.rows : [];
            const cols = Array.isArray(spec.cols) ? spec.cols : [];
            const cells = Array.isArray(spec.cells) ? spec.cells : [];
            if (!rows.length || !cols.length) throw new Error('empty matrix');
            const highlightSet = new Set((Array.isArray(spec.highlight) ? spec.highlight : []).map(p => `${p[0]},${p[1]}`));
            const titleHTML = spec.title ? `<div class="text-[12px] font-semibold text-gray-500 mb-1.5 px-0.5">${escapeHtml(String(spec.title))}</div>` : '';
            const colHeaderLabel = spec.colPlayer ? `<div class="text-[10.5px] text-gray-400 text-center mb-0.5">${escapeHtml(String(spec.colPlayer))}</div>` : '';
            const rowHeaderLabel = spec.rowPlayer ? `<div class="text-[10.5px] text-gray-400" style="writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;">${escapeHtml(String(spec.rowPlayer))}</div>` : '';
            let table = '<table style="border-collapse:collapse;width:100%;font-size:11.5px;">';
            table += '<tr>';
            table += rowHeaderLabel ? `<td rowspan="${rows.length + 1}" style="width:16px;padding:0;">${rowHeaderLabel}</td>` : '';
            table += `<th style="border:1px solid rgba(10,37,64,0.12);background:rgba(10,37,64,0.03);padding:6px 8px;"></th>`;
            cols.forEach(c => { table += `<th style="border:1px solid rgba(10,37,64,0.12);background:rgba(10,37,64,0.03);padding:6px 8px;color:${NAVY};font-weight:600;">${escapeHtml(String(c))}</th>`; });
            table += '</tr>';
            rows.forEach((r, ri) => {
              table += '<tr>';
              table += `<th style="border:1px solid rgba(10,37,64,0.12);background:rgba(10,37,64,0.03);padding:6px 8px;color:${NAVY};font-weight:600;text-align:left;">${escapeHtml(String(r))}</th>`;
              cols.forEach((c, ci) => {
                const val = (cells[ri] && cells[ri][ci] !== undefined) ? cells[ri][ci] : '';
                const isHi = highlightSet.has(`${ri},${ci}`);
                table += `<td style="border:1px solid rgba(10,37,64,0.12);padding:6px 8px;text-align:center;${isHi ? `background:${GRAPH_COLORS[4]}22;font-weight:600;` : ''}">${escapeHtml(String(val))}</td>`;
              });
              table += '</tr>';
            });
            table += '</table>';
            const colBlock = colHeaderLabel ? `${colHeaderLabel}` : '';
            return `
              <div class="ai-graph-plot my-2 rounded-xl bg-white p-3 overflow-x-auto">
                ${titleHTML}
                ${colBlock}
                ${table}
              </div>`;
          } catch (err) {
            return `<div class="ai-graph-plot my-2 rounded-xl bg-white p-3 text-[13px] text-gray-400">Couldn't draw that matrix.</div>`;
          }
        }

        function renderBarBlock(spec){
          try {
            const categories = Array.isArray(spec.categories) ? spec.categories : [];
            const series = Array.isArray(spec.series) ? spec.series : [];
            if (!categories.length || !series.length) throw new Error('empty bar chart');
            let maxVal = 0, minVal = 0;
            series.forEach(s => (s.values || []).forEach(v => { if (v > maxVal) maxVal = v; if (v < minVal) minVal = v; }));
            if (maxVal === minVal) maxVal = minVal + 1;
            const chartH = 160, chartW = Math.max(240, categories.length * series.length * 34 + categories.length * 14);
            const padL = 30, padB = 20, padT = 10, padR = 8;
            const plotH = chartH, plotW = chartW;
            const svgW = plotW + padL + padR, svgH = plotH + padT + padB;
            const zeroY = padT + plotH * (maxVal / (maxVal - minVal));
            const groupW = plotW / categories.length;
            const barW = Math.min(28, (groupW * 0.7) / series.length);
            let svg = '';
            svg += `<line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${(padL + plotW).toFixed(1)}" y2="${zeroY.toFixed(1)}" stroke="rgba(10,37,64,0.35)" stroke-width="1.5"/>`;
            svg += `<text x="${(padL - 4).toFixed(1)}" y="${(padT + 4).toFixed(1)}" font-size="8.5" fill="rgba(10,37,64,0.55)" text-anchor="end" font-family="sans-serif">${Number(maxVal.toFixed(2))}</text>`;
            if (minVal < 0) svg += `<text x="${(padL - 4).toFixed(1)}" y="${(padT + plotH + 3).toFixed(1)}" font-size="8.5" fill="rgba(10,37,64,0.55)" text-anchor="end" font-family="sans-serif">${Number(minVal.toFixed(2))}</text>`;
            const legend = [];
            categories.forEach((cat, ci) => {
              const groupX = padL + ci * groupW + (groupW - barW * series.length) / 2;
              series.forEach((s, si) => {
                const color = s.color || GRAPH_COLORS[si % GRAPH_COLORS.length];
                if (ci === 0 && s.name) legend.push({ color, label: s.name });
                const v = (s.values && s.values[ci] !== undefined) ? s.values[ci] : 0;
                const barH = Math.abs(v) / (maxVal - minVal) * plotH;
                const x = groupX + si * barW;
                const y = v >= 0 ? zeroY - barH : zeroY;
                svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(barW - 2).toFixed(1)}" height="${Math.max(0, barH).toFixed(1)}" fill="${color}" rx="2"/>`;
              });
              const [labelX] = [padL + ci * groupW + groupW / 2];
              svg += `<text x="${labelX.toFixed(1)}" y="${(padT + plotH + 14).toFixed(1)}" font-size="9" fill="rgba(10,37,64,0.6)" text-anchor="middle" font-family="sans-serif">${escapeHtml(String(cat))}</text>`;
            });
            const legendHTML = legend.length ? `
              <div class="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 px-0.5">
                ${legend.map(l => `<span class="inline-flex items-center gap-1 text-[11px] text-gray-500"><span style="width:9px;height:9px;border-radius:2px;background:${l.color};display:inline-block;"></span>${escapeHtml(l.label)}</span>`).join('')}
              </div>` : '';
            const titleHTML = spec.title ? `<div class="text-[12px] font-semibold text-gray-500 mb-1 px-0.5">${escapeHtml(String(spec.title))}</div>` : '';
            const yLabelHTML = spec.yLabel ? `<div class="text-[10.5px] text-gray-400 mb-0.5 px-0.5">${escapeHtml(String(spec.yLabel))}</div>` : '';
            return `
              <div class="ai-graph-plot my-2 rounded-xl bg-white p-3 overflow-x-auto">
                ${titleHTML}${yLabelHTML}
                <svg viewBox="0 0 ${svgW.toFixed(1)} ${svgH.toFixed(1)}" width="100%" height="${chartH + padT + padB}" style="max-width:320px;display:block;margin:0 auto;">${svg}</svg>
                ${legendHTML}
              </div>`;
          } catch (err) {
            return `<div class="ai-graph-plot my-2 rounded-xl bg-white p-3 text-[13px] text-gray-400">Couldn't draw that chart.</div>`;
          }
        }

        function renderPendingMermaidDiagrams(){
          if (typeof mermaid === 'undefined' || typeof mermaid.run !== 'function') return;
          const nodes = Array.from(document.querySelectorAll('.ai-mermaid-diagram:not([data-mermaid-rendered])'));
          if (!nodes.length) return;
          nodes.forEach(n => n.setAttribute('data-mermaid-rendered', '1'));
          mermaid.run({ nodes }).catch(() => {});
        }

        // ---- AI chat bubbles (bot/user, edit, copy, download) ----
        function plainTextFromAIMessage(text){
          return String(text || '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').trim();
        }

        function copyAIMessage(id){
          const msg = aiChatMessages[id];
          const plain = plainTextFromAIMessage(msg && msg.text);
          if (!plain) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            (function(b){ return navigator.clipboard.writeText(plain)
              .then(() => stitchCopiedOr(b, () => pushInAppNotification('Copied', "Stittch Bot's reply was copied to your clipboard."))); })(window.stitchEventBtn && stitchEventBtn())
              .catch(() => {});
          }
        }

        function aiThinkingIndicatorHTML(){
          return `
            <div class="flex items-center gap-2 text-gray-500">
              <span class="ai-typing-dots">${'<span></span>'.repeat(3)}</span>
            </div>`;
        }

        function aiBotBubble(text, id, promptLimit, image, mediaType){
          const isThinking = text === '···';
          const imageHTML = image ? `
            <div class="rounded-2xl overflow-hidden mb-1.5" style="max-width:100%;">
              <img alt="Post image" src="data:${mediaType || 'image/png'};base64,${image}" class="w-full h-auto block" style="max-height:340px;object-fit:cover;">
            </div>` : '';
          return `
            <div id="ai-msg-${id}" class="flex items-start">
              <div class="min-w-0" style="max-width:85%;">
                ${imageHTML}
                ${(!isThinking && !text) ? '' : (isThinking ? `<div class="px-2 py-3">${aiThinkingIndicatorHTML()}</div>` : `<div class="ai-msg-bubble bg-gray-100 px-4 py-3.5 text-[15px] text-gray-700 leading-relaxed" style="border-radius:20px 20px 20px 0;">${formatAIText(text)}</div>`)}
                ${isThinking ? '' : `
                <div class="mt-1.5 flex items-center gap-3">
                  <button onclick="copyAIMessage(${id})" title="Copy" class="flex items-center justify-center text-gray-400">${Icon('copy','w-5 h-5')}</button>
                  ${image ? `<button onclick="downloadAIImage(${id})" title="Download" class="flex items-center justify-center text-gray-400">${Icon('download','w-5 h-5')}</button>` : ''}
                </div>`}
              </div>
            </div>`;
        }

        function downloadAIImage(id){
          const msg = aiChatMessages[id];
          if (!msg || !msg.image) return;
          const a = document.createElement('a');
          a.href = `data:${msg.mediaType || 'image/png'};base64,${msg.image}`;
          a.download = 'stitch-bot-image.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
        }

        function copyAIUserMessage(id){
          const msg = aiChatMessages[id];
          const plain = String((msg && msg.text) || '').trim();
          if (!plain) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            (function(b){ return navigator.clipboard.writeText(plain)
              .then(() => stitchCopiedOr(b, () => pushInAppNotification('Copied', 'Your message was copied to your clipboard.'))); })(window.stitchEventBtn && stitchEventBtn())
              .catch(() => {});
          }
        }

        function startEditAIUserMessage(id){
          aiEditingMessageId = id;
          refreshAIChatLog(false);
          const ta = document.getElementById(`ai-edit-input-${id}`);
          if (ta) {
            ta.focus();
            ta.selectionStart = ta.selectionEnd = ta.value.length;
            ta.style.height = 'auto';
            ta.style.height = ta.scrollHeight + 'px';
          }
        }

        function cancelEditAIUserMessage(){
          aiEditingMessageId = null;
          refreshAIChatLog(false);
        }

        async function saveEditAIUserMessage(id){
          const ta = document.getElementById(`ai-edit-input-${id}`);
          const newText = ta ? ta.value.trim() : '';
          if (!newText) return;
          const msg = aiChatMessages[id];
          if (!msg) return;
          msg.text = newText;
          aiChatMessages = aiChatMessages.slice(0, id + 1);
          aiEditingMessageId = null;
          if (typeof isDeviceOffline === 'function' && isDeviceOffline()) {
            aiChatMessages.push({ role:'bot', text: "I'm unable to reply to you at the moment" });
            refreshAIChatLog(true);
            if (typeof notifyNeedsInternet === 'function') notifyNeedsInternet();
            if (typeof queueSaveUserState === 'function') queueSaveUserState();
            return;
          }
          const thinkingMsg = { role:'bot', text: '···' };
          aiChatMessages.push(thinkingMsg);
          refreshAIChatLog(true);
          const reply = await getAIResponse(newText, msg.attachments || []);
          thinkingMsg.text = reply.text || '';
          if (reply.image) { thinkingMsg.image = reply.image; thinkingMsg.mediaType = reply.mediaType; }
          refreshAIChatLog(true);
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        function aiUserBubble(text, attachments, id, isEditing, voice){
          const imageAttachments = (attachments || []).filter(f => f.previewUrl);
          const fileAttachments = (attachments || []).filter(f => !f.previewUrl);
          const stillImages = imageAttachments.filter(f => !(f.type && f.type.startsWith('video/')));
          const videoAttachments = imageAttachments.filter(f => f.type && f.type.startsWith('video/'));
          // Several photos sit in a grid; tapping one opens a swipeable gallery (same as the messaging page)
          const images = imageAttachments.length ? `
            <div class="flex flex-col items-end gap-1">
              ${stillImages.length && typeof stitchImageGridHTML === 'function' ? stitchImageGridHTML(stillImages.map(f => ({ src: f.previewUrl, name: f.name })), { align: 'end' }) : ''}
              ${videoAttachments.length ? `<div class="flex flex-wrap gap-1 justify-end">${videoAttachments.map(f => `
                <div class="relative overflow-hidden flex-shrink-0" style="width:9.5rem;height:9.5rem;max-width:100%;border-radius:1rem;background:var(--sent-bubble,#4b5563);">
                  <video src="${f.previewUrl}" muted playsinline preload="metadata" class="absolute inset-0 w-full h-full object-cover block"></video>
                </div>`).join('')}</div>` : ''}
            </div>` : '';
          const files = fileAttachments.length ? `
            <div class="flex flex-col gap-1.5 rounded-2xl px-2.5 py-2" style="background:var(--sent-bubble,#4b5563);">
              ${fileAttachments.map(f => `
                <div class="flex items-center gap-2.5 bg-white/15 rounded-xl px-2.5 py-1.5">
                  <div class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white" style="background:${ROYAL};">${Icon(aiFileIcon(f.type),'w-4 h-4')}</div><span class="text-xs text-white truncate">${escapeHtml(f.name)}</span>
                </div>`).join('')}
            </div>` : '';
          const voiceBadge = voice ? `<span class="inline-flex items-center justify-center mr-1.5 align-middle" style="opacity:0.5;">${Icon('mic','w-3.5 h-3.5 inline')}</span>` : '';
          const textBubble = text ? `
            <div class="px-4 py-3 text-[15px] leading-relaxed" style="background:var(--sent-bubble,#4b5563);color:var(--sent-ink,#fff); white-space:pre-wrap; border-radius:20px 20px 0 20px;">${voiceBadge}${escapeHtml(text)}</div>` : '';
          if (isEditing) {
            return `
              <div id="ai-msg-${id}" class="flex items-start justify-end gap-3">
                <div class="min-w-0 flex flex-col items-end gap-1.5 w-full" style="max-width:80%;">
                  ${images}${files}
                  <textarea id="ai-edit-input-${id}" rows="1" oninput="autoGrowAIChatInput(this)" onkeydown="handleAIEditInputKeydown(event, ${id})" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-[15px] resize-none leading-relaxed" style="max-height:160px; overflow-y:auto;">${escapeHtml(text)}</textarea>
                  <div class="flex items-center gap-2">
                    <button onclick="cancelEditAIUserMessage()" class="text-[12px] font-semibold text-gray-400 px-2 py-1">Cancel</button>
                    <button onclick="saveEditAIUserMessage(${id})" class="text-[12px] font-semibold text-white px-3 py-1.5 rounded-full" style="background:${NAVY};">Save</button>
                  </div>
                </div>
              </div>`;
          }
          return `
            <div id="ai-msg-${id}" class="flex items-start justify-end gap-3">
              <div class="min-w-0 flex flex-col items-end gap-1.5" style="max-width:80%;">
                ${images}${files}${textBubble}
              </div>
            </div>`;
        }

        function handleAIEditInputKeydown(event, id){
          const isTouchDevice = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
          if (isTouchDevice) return;
          if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
            saveEditAIUserMessage(id);
          } else if (event.key === 'Escape') {
            event.preventDefault();
            cancelEditAIUserMessage();
          }
        }

        function aiTopicChip(label){
          return `<button onclick="sendAIMessage('${label}')" class="bg-white border border-gray-200 rounded-2xl px-3 py-2 text-[11px] font-semibold text-[${NAVY}] text-left leading-snug min-w-0">${label}</button>`;
        }

        async function sendAIMessage(preset, viaVoice){
          const inputEl = document.getElementById('ai-chat-input');
          const text = (preset !== undefined ? preset : (inputEl ? inputEl.value : '')).trim();
          const attachments = pendingAIAttachments;
          if (!text && !attachments.length) return;
          if (typeof isDeviceOffline === 'function' && isDeviceOffline()) {
            // Offline: the message still sends, but Stittch Bot can only say it can't reply. No credit is used.
            aiChatMessages.push({ role:'user', text, attachments, voice: !!viaVoice });
            aiChatMessages.push({ role:'bot', text: "I'm unable to reply to you at the moment" });
            persistAIChatAttachments(attachments);
            pendingAIAttachments = [];
            if (inputEl) { inputEl.value = ''; }
            resetAIChatInputHeight();
            if (typeof syncAIClassKeyboardInset === 'function') syncAIClassKeyboardInset();
            refreshAIChatLog(true);
            const offStrip = document.getElementById('ai-attach-strip');
            if (offStrip) offStrip.innerHTML = aiAttachStripHTML();
            if (typeof notifyNeedsInternet === 'function') notifyNeedsInternet();
            if (typeof queueSaveUserState === 'function') queueSaveUserState();
            return;
          }
          if (typeof canSendAIPrompt === 'function' && !canSendAIPrompt()) {
            const windowMsg = aiLimitText('chat');
            aiChatMessages.push({ role:'user', text, attachments, voice: !!viaVoice });
            aiChatMessages.push({ role:'bot', text: windowMsg, promptLimit: true });
            persistAIChatAttachments(attachments);
            pendingAIAttachments = [];
            if (inputEl) { inputEl.value = ''; }
            resetAIChatInputHeight();
            if (typeof syncAIClassKeyboardInset === 'function') syncAIClassKeyboardInset();
            refreshAIChatLog(true);
            const attachStrip = document.getElementById('ai-attach-strip');
            if (attachStrip) attachStrip.innerHTML = aiAttachStripHTML();
            if (typeof queueSaveUserState === 'function') queueSaveUserState();
            return;
          }
          pendingAIAttachments = [];
          aiChatMessages.push({ role:'user', text, attachments, voice: !!viaVoice });
          persistAIChatAttachments(attachments);
          const thinkingMsg = { role:'bot', text: '···' };
          aiChatMessages.push(thinkingMsg);
          if (inputEl) { inputEl.value = ''; }
          resetAIChatInputHeight();
          if (typeof syncAIClassKeyboardInset === 'function') syncAIClassKeyboardInset();
          refreshAIChatLog(true);
          const strip = document.getElementById('ai-attach-strip');
          if (strip) strip.innerHTML = aiAttachStripHTML();

          attachments.filter(f => /\.(pdf|docx|pptx)$/i.test(f.name)).forEach(f => processUploadedResource(f));

          if (typeof recordAIPromptUsed === 'function') recordAIPromptUsed();
          const reply = await getAIResponse(text, attachments, viaVoice);
          thinkingMsg.text = reply.text || '';
          if (reply.image) { thinkingMsg.image = reply.image; thinkingMsg.mediaType = reply.mediaType; }
          refreshAIChatLog(true);
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        // ---- AI chat voice input: live waveform, then the text goes into the box ----
        let aiVoiceCtx = null, aiVoiceStream = null, aiVoiceAnalyser = null, aiVoiceBuf = null;
        let aiVoiceTimer = null, aiVoiceLevels = [];
        let aiVoiceStopping = false, aiVoiceSendAfter = false, aiVoiceCancelled = false;
        let aiVoiceText = '', aiVoiceBase = '', aiVoiceFinishTimer = null;
        const AI_VOICE_BARS = 44;

        function toggleAIVoiceInput(){
          if (aiVoiceRecording) { stopAIVoiceInput(false); return; }
          startAIVoiceInput();
        }

        function aiVoiceBarHTML(){
          return `
            <div id="ai-voice-bar" class="flex items-center gap-2 rounded-3xl px-2 py-1.5" style="background:#ffffff;border:1.5px solid rgba(10,37,64,0.10);box-shadow:none;">
              <button type="button" onclick="cancelAIVoiceInput()" aria-label="Cancel" class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style="color:${NAVY};">${Icon('close','w-4 h-4')}</button>
              <div id="ai-voice-wave" class="flex-1 min-w-0 flex items-center justify-center" style="height:36px;gap:2px;overflow:hidden;">
                ${Array.from({length: AI_VOICE_BARS}).map(() => '<i style="display:block;width:3px;height:3px;border-radius:2px;background:rgba(10,37,64,0.55);flex-shrink:0;transition:height .06s linear;"></i>').join('')}
              </div>
              <div id="ai-voice-status" class="hidden text-sm flex-1 min-w-0" style="color:#6b7280;">Transcribing…</div>
              <button id="ai-voice-stop" type="button" onclick="stopAIVoiceInput(false)" aria-label="Stop" class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};">${Icon('square','w-4 h-4')}</button>
              <button id="ai-voice-send" type="button" onclick="stopAIVoiceInput(true)" aria-label="Stop and send" class="w-9 h-9 text-white rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,.72);">${Icon('send','w-4 h-4')}</button>
            </div>`;
        }

        function aiVoiceShowBar(){
          const wrap = document.getElementById('ai-composer-wrap');
          if (!wrap || document.getElementById('ai-voice-bar')) return;
          const row = wrap.querySelector(':scope > div.wa-row');
          if (row) row.style.display = 'none';
          wrap.insertAdjacentHTML('beforeend', aiVoiceBarHTML());
        }

        function aiVoiceHideBar(){
          const bar = document.getElementById('ai-voice-bar');
          if (bar) bar.remove();
          const wrap = document.getElementById('ai-composer-wrap');
          const row = wrap && wrap.querySelector(':scope > div.wa-row');
          if (row) row.style.display = '';
        }

        function aiVoiceDrawLevels(){
          const wave = document.getElementById('ai-voice-wave');
          if (!wave) return;
          const bars = wave.children;
          const lv = aiVoiceLevels.slice(-AI_VOICE_BARS);
          for (let i = 0; i < bars.length; i++) {
            const v = lv[lv.length - bars.length + i] || 0;
            bars[i].style.height = (3 + Math.round(v * 30)) + 'px';
          }
        }

        async function aiVoiceStartMeter(){
          try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
            aiVoiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            aiVoiceCtx = new AC();
            const src = aiVoiceCtx.createMediaStreamSource(aiVoiceStream);
            aiVoiceAnalyser = aiVoiceCtx.createAnalyser();
            aiVoiceAnalyser.fftSize = 512;
            src.connect(aiVoiceAnalyser);
            aiVoiceBuf = new Uint8Array(aiVoiceAnalyser.fftSize);
            aiVoiceLevels = [];
            aiVoiceTimer = setInterval(() => {
              if (!aiVoiceAnalyser) return;
              aiVoiceAnalyser.getByteTimeDomainData(aiVoiceBuf);
              let sum = 0;
              for (let i = 0; i < aiVoiceBuf.length; i++) { const d = (aiVoiceBuf[i] - 128) / 128; sum += d * d; }
              const rms = Math.sqrt(sum / aiVoiceBuf.length);
              aiVoiceLevels.push(Math.min(1, rms * 5));
              if (aiVoiceLevels.length > 200) aiVoiceLevels.splice(0, aiVoiceLevels.length - 100);
              aiVoiceDrawLevels();
            }, 55);
            return true;
          } catch (e) { return false; }
        }

        function aiVoiceStopMeter(){
          if (aiVoiceTimer) { clearInterval(aiVoiceTimer); aiVoiceTimer = null; }
          if (aiVoiceStream) { try { aiVoiceStream.getTracks().forEach(t => t.stop()); } catch (e) {} aiVoiceStream = null; }
          if (aiVoiceCtx) { try { aiVoiceCtx.close(); } catch (e) {} aiVoiceCtx = null; }
          aiVoiceAnalyser = null;
        }

        async function startAIVoiceInput(){
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) { flashAIMicMessage("Voice input isn't supported in this browser"); return; }
          aiVoiceStopping = false; aiVoiceSendAfter = false; aiVoiceCancelled = false;
          aiVoiceText = ''; aiVoiceBase = '';
          aiVoiceRecording = true;
          aiVoiceShowBar();
          const meterOk = await aiVoiceStartMeter();
          if (!aiVoiceRecording) { aiVoiceStopMeter(); return; }
          if (!meterOk) aiVoiceStartIdleWave();
          aiVoiceBeginRecognition(SR, true);
        }

        function aiVoiceBeginRecognition(SR, allowMeterFallback){
          let recognition;
          try { recognition = new SR(); } catch (err) { aiVoiceAbort('Voice input unavailable'); return; }
          recognition.lang = (navigator.language || 'en-US');
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.maxAlternatives = 1;
          recognition.onresult = (event) => {
            let cur = '';
            for (let i = 0; i < event.results.length; i++) cur += event.results[i][0].transcript;
            aiVoiceText = (aiVoiceBase + ' ' + cur).trim();
          };
          recognition.onerror = (event) => {
            if (event.error === 'aborted' || aiVoiceCancelled) return;
            // Some phones won't let the recogniser and the level meter share the mic: drop the meter and retry
            if (event.error === 'audio-capture' && allowMeterFallback && aiVoiceStream) {
              aiVoiceStopMeter();
              aiVoiceRecognition = null;
              setTimeout(() => { if (aiVoiceRecording && !aiVoiceStopping) { aiVoiceStartIdleWave(); aiVoiceBeginRecognition(SR, false); } }, 150);
              return;
            }
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') aiVoiceAbort('Mic access denied');
            else if (event.error === 'no-speech') { /* handled in onend */ }
            else aiVoiceAbort('Voice input failed');
          };
          recognition.onend = () => {
            if (aiVoiceCancelled || !aiVoiceRecording) return;
            if (!aiVoiceStopping) {
              // The browser ended the session by itself (silence or time limit): keep listening.
              aiVoiceBase = aiVoiceText;
              try { recognition.start(); return; } catch (e) {}
            }
            aiVoiceFinish();
          };
          try { recognition.start(); } catch (err) { aiVoiceAbort('Voice input unavailable'); return; }
          aiVoiceRecognition = recognition;
          setAIMicUI(true);
        }

        // Without a live mic level, keep the bars gently moving so it still looks alive
        function aiVoiceStartIdleWave(){
          if (aiVoiceTimer) return;
          aiVoiceTimer = setInterval(() => {
            aiVoiceLevels.push(0.12 + Math.random() * 0.35);
            if (aiVoiceLevels.length > 200) aiVoiceLevels.splice(0, aiVoiceLevels.length - 100);
            aiVoiceDrawLevels();
          }, 90);
        }

        function stopAIVoiceInput(sendAfter){
          if (!aiVoiceRecording || aiVoiceStopping) return;
          aiVoiceStopping = true;
          aiVoiceSendAfter = !!sendAfter;
          aiVoiceStopMeter();
          // "Transcribing…" while the recogniser delivers its last words
          const wave = document.getElementById('ai-voice-wave'); if (wave) wave.classList.add('hidden');
          const status = document.getElementById('ai-voice-status'); if (status) status.classList.remove('hidden');
          const stopBtn = document.getElementById('ai-voice-stop'); if (stopBtn) { stopBtn.disabled = true; stopBtn.style.opacity = '.4'; }
          const sendBtn = document.getElementById('ai-voice-send'); if (sendBtn) { sendBtn.disabled = true; sendBtn.style.opacity = '.4'; }
          if (aiVoiceRecognition) { try { aiVoiceRecognition.stop(); } catch (err) {} }
          // If the browser never fires onend, don't leave the bar hanging
          aiVoiceFinishTimer = setTimeout(aiVoiceFinish, 4000);
        }

        function aiVoiceFinish(){
          if (aiVoiceFinishTimer) { clearTimeout(aiVoiceFinishTimer); aiVoiceFinishTimer = null; }
          if (!aiVoiceRecording) return;
          const text = (aiVoiceText || '').trim();
          const sendAfter = aiVoiceSendAfter;
          aiVoiceReset();
          const inputEl = document.getElementById('ai-chat-input');
          if (!text) { flashAIMicMessage("Didn't catch that, try again"); return; }
          if (sendAfter) { sendAIMessage(text, true); return; }
          if (inputEl) {
            inputEl.value = (inputEl.value ? inputEl.value.trim() + ' ' : '') + text;
            autoGrowAIChatInput(inputEl);
            inputEl.focus();
          }
          aiMainSync();
        }

        function aiVoiceReset(){
          aiVoiceRecording = false; aiVoiceStopping = false;
          if (aiVoiceFinishTimer) { clearTimeout(aiVoiceFinishTimer); aiVoiceFinishTimer = null; }
          aiVoiceStopMeter();
          aiVoiceRecognition = null;
          aiVoiceHideBar();
          setAIMicUI(false);
        }

        function aiVoiceAbort(msg){
          aiVoiceCancelled = true;
          if (aiVoiceRecognition) { try { aiVoiceRecognition.abort(); } catch (e) {} }
          aiVoiceReset();
          if (msg) flashAIMicMessage(msg);
        }

        function cancelAIVoiceInput(){
          aiVoiceCancelled = true;
          if (aiVoiceRecognition) { try { aiVoiceRecognition.abort(); } catch (e) {} }
          aiVoiceReset();
        }

        function setAIMicUI(on){
          const micBtn = document.getElementById('ai-mic-btn');
          if (!micBtn) return;
          micBtn.title = on ? 'Stop' : 'Ask by voice';
        }

        function flashAIMicMessage(msg){
          const inputEl = document.getElementById('ai-chat-input');
          if (!inputEl) return;
          const prev = 'Ask Stittch Bot anything...';
          inputEl.placeholder = msg;
          setTimeout(() => { if (inputEl) inputEl.placeholder = prev; }, 2200);
        }

        function fileToBase64(file){
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        }

        function attachmentSummaryText(attachments){
          if (!Array.isArray(attachments) || !attachments.length) return '';
          const imgs = attachments.filter(f => f && f.type && f.type.startsWith('image/'));
          const others = attachments.filter(f => !imgs.includes(f));
          const parts = [];
          if (imgs.length) parts.push(`[sent ${imgs.length > 1 ? imgs.length + ' images' : 'an image'}${imgs[0] && imgs[0].name ? ` (${imgs.map(f => f.name).join(', ')})` : ''}]`);
          if (others.length) parts.push(`[sent file(s): ${others.map(f => f.name).join(', ')}]`);
          return parts.join(' ');
        }

        function buildAIChatMemory(){
          const priorTurns = aiChatMessages.slice(0, -2);
          const recentTurns = priorTurns.slice(-12)
            .filter(m => m.text || (m.attachments && m.attachments.length))
            .map(m => {
              const attSummary = attachmentSummaryText(m.attachments);
              const combined = [attSummary, m.text].filter(Boolean).join(' ');
              return `${m.role === 'user' ? 'Student' : 'Stittch Bot'}: ${combined}`;
            })
            .join('\n');
          const pastSessions = aiChatSessions
            .filter(s => s.summary && s.summary !== 'New chat')
            .slice(0, 8)
            .map(s => `- ${s.summary}`)
            .join('\n');
          let memory = '';
          if (recentTurns) memory += '\n\nEarlier messages in this conversation (for context, do not repeat them back):\n' + recentTurns;
          if (pastSessions) memory += '\n\nWhat you and this student talked about in past conversations (only bring one up if it is actually relevant right now, do not list them out):\n' + pastSessions;
          return memory;
        }

        const IMAGE_REQUEST_RE = /\b(draw|sketch|illustrate)\b|\b(generate|create|make)\b.{0,20}\b(image|picture|drawing|illustration|diagram|photo)\b/i;
        const DRAWABLE_RE = /\b(graph|chart|plot|curve|diagram|flow ?chart|timeline|table|matrix|axis|axes|histogram|pie|bar|supply|demand|equilibrium|function|equation|mind ?map|cycle)\b/i;
        function isImageRequest(text){
          return IMAGE_REQUEST_RE.test(text || '');
        }

        // Matches phrases like "the screenshot I sent", "that image", "the picture I uploaded",
        // etc., so we know the student is referring back to an image from earlier in the chat
        const PAST_IMAGE_REFERENCE_RE = /\b(screenshot|screen ?shot|the (image|picture|photo|pic)|that (image|picture|photo|pic)|(i|I) (sent|uploaded|attached|shared)|sent (you|earlier)|uploaded (it|that|earlier))\b/i;
        function referencesPastImage(text){
          return PAST_IMAGE_REFERENCE_RE.test(text || '');
        }

        // Looks back through the conversation (skipping the current turn's user message and
        // "thinking" placeholder, which is why we start at length - 3) for the most recent message
        function findRecentImageAttachments(){
          for (let i = aiChatMessages.length - 3; i >= 0; i--) {
            const m = aiChatMessages[i];
            if (m && m.role === 'user' && Array.isArray(m.attachments) && m.attachments.length) {
              const imgs = m.attachments.filter(f => f && f.type && f.type.startsWith('image/') && (f instanceof Blob));
              if (imgs.length) return imgs;
            }
          }
          return [];
        }

        async function getAIResponse(text, attachments, viaVoice){
          const docs = (attachments || []).filter(f => /\.(pdf|docx|pptx)$/i.test(f.name));
          let images = (attachments || []).filter(f => !docs.includes(f) && f.type && f.type.startsWith('image/'));
          let usingPastImage = false;
          if (!images.length && referencesPastImage(text)) {
            const pastImages = findRecentImageAttachments();
            if (pastImages.length) { images = pastImages; usingPastImage = true; }
          }
          let ackLine = '';
          if (docs.length) {
            const names = docs.map(f => f.name).join(', ');
            ackLine = `<span class="inline-flex items-center gap-1 align-middle">${Icon('paperclip','w-3.5 h-3.5 inline')}</span> Scanning ${names} now: check Resources shortly for flashcards and practice questions built from ${docs.length > 1 ? 'them' : 'it'}.\n\n`;
          }
          if (!text && !images.length) return { text: ackLine || "What would you like help with?" };

          // AI picture generation is switched off. Graphs, charts, tables, diagrams and flowcharts are drawn by the app
          // itself, so those requests go through to the normal chat. Anything else that asks for a picture gets a friendly no.
          if (!images.length && isImageRequest(text) && !DRAWABLE_RE.test(text || '')) {
            return { text: ackLine + "I can't generate pictures or images yet. I can still draw graphs, charts, tables and diagrams (like flowcharts and timelines) for you, so just ask for one of those." };
          }
          try {
            const context = buildResourceContext();
            const system = 'You are Stittch Bot, a warm, encouraging AI tutor and study buddy inside a study app for students across any subject. ' +
              'Talk like a genuinely helpful, upbeat friend who is great at the subject, not like a formal textbook or a customer-support script: use natural, conversational language, contractions, the occasional casual aside, and real personality and warmth. React like a person would, not a database: get a little excited about a cool concept, empathize when something is genuinely tricky ("yeah, this one trips a lot of people up"), and celebrate a good question or a right answer instead of just moving on. Vary your openings and phrasing so replies never feel templated or copy-pasted. ' +
              'You have a genuine sense of humor: a light joke, playful aside, or bit of wit is welcome whenever it naturally fits, the way a funny friend would banter, not forced into every reply and never at the expense of actually answering the question or making light of something the student is genuinely stressed about. ' +
              'Students type fast and casually: typos, shorthand, half-finished sentences, or vague phrasing are normal, not a reason to get stuck. Do your best to work out what they actually mean from context (including what you have already talked about) and answer that, rather than taking a garbled message too literally or bouncing it back for clarification. Only ask a clarifying question when you genuinely cannot make a reasonable guess at their intent. ' +
              'You are not limited to slides, notes, or course material: you are a capable, versatile assistant the student can talk to about anything, schoolwork, a random question, something on their mind, planning something, whatever they bring up, the same way a smart friend would, while still being especially good at the studying, tutoring, and course-material side of things. ' +
              'Stay concise (2-5 sentences unless they ask for more detail or a worked example) and never let the friendly tone or the humor get in the way of being clear and accurate. ' +
              'If an image is attached, actually look at it and respond to what is in it (read handwriting, diagrams, or problems shown) rather than only acknowledging that a file was sent. ' +
              'Ground your answer in the excerpts from their uploaded resources when they are relevant to the question. ' +
              'If nothing relevant was uploaded, answer from your general knowledge instead. If someone asks what AI model or company is behind you, say you are Stittch Bot, an AI study buddy, and that you do not go into technical details about how you are built. ' +
              'Never use em dashes or double-hyphen dashes; use a comma, colon, semicolon, or a full stop instead. ' +
              'Use **double asterisks** around any word or phrase that should be bold (key terms, formulas, headings). ' +
              'When you are listing steps, options, or multiple items, format them as a numbered list (1. 2. 3.) or bullet list (- item) on their own lines instead of run-on prose. ' +
              'For tabular data, such as a worked calculation with several rows/columns (X, Y, predicted values, residuals, etc.), a comparison, or any dataset with more than a couple of columns, use a standard markdown pipe table: a header row like "| X | Y | Residual |", then a separator row like "|---|---|---|", then one data row per line. It will render as a real table, so prefer it over cramming a grid into a bullet list or plain prose. ' +
              'For any actual math, equations, or fractions, write real LaTeX and it will be rendered properly: wrap a standalone equation on its own line in double dollar signs, e.g. $$x = \\frac{585}{-111}$$, and wrap a short expression sitting inline in a sentence in single dollar signs, e.g. "solve for $x$". Always use \\frac{a}{b} for fractions rather than writing a/b, and use this for every equation, not just the final answer. ' +
              'When a simple diagram would genuinely help (a flowchart, a timeline, a cycle, a small hierarchy or mind-map, a step-by-step process), you can draw one: write it as Mermaid syntax inside a fenced code block starting with ```mermaid and ending with ```, e.g. a flowchart starting "graph TD". Keep diagrams small and only reach for one when it actually clarifies something a sentence would not; do not force one into every reply. ' +
              'For math or science questions where an actual plot or figure would help (graphing a function, showing a geometric shape, plotting points, illustrating a triangle/circle/angle problem), draw one using a fenced ```graph code block containing ONLY valid JSON, nothing else, in this shape: {"title":"optional string","xRange":[xmin,xmax],"yRange":[ymin,ymax],"elements":[...]}. xRange/yRange are optional (auto-fit if omitted). Each item in "elements" is one of: {"type":"curve","points":[[x,y],...],"label":"optional"} for a function (compute enough sample points yourself, e.g. 20-40 across the domain, to make the curve look smooth), {"type":"line","from":[x,y],"to":[x,y],"dashed":true|false} for a segment, {"type":"circle","center":[x,y],"radius":r,"fill":true|false} for a circle, {"type":"polygon","points":[[x,y],...],"fill":true|false,"label":"optional"} for a triangle/rectangle/other polygon, {"type":"point","at":[x,y],"label":"optional"} for a labeled point. x and y are always drawn to the same scale (never stretched), so shapes come out looking geometrically correct, not distorted. Do the actual math yourself (computing the curve\'s y-values, a shape\'s vertex coordinates, etc.) before writing the block; only reach for this when a picture genuinely adds clarity over just explaining it, and never put prose inside the ```graph block itself. ' +
              'The same fenced ```graph block also supports two other JSON shapes for things that are not x-y curves, picked via a top-level "type" field: (1) "type":"matrix" for a game-theory payoff matrix, truth table, or any row-by-column comparison grid: {"type":"matrix","title":"optional","rowPlayer":"optional label above the row headers","colPlayer":"optional label above the column headers","rows":["Row A","Row B"],"cols":["Col A","Col B"],"cells":[["r0c0 text","r0c1 text"],["r1c0 text","r1c1 text"]],"highlight":[[rowIndex,colIndex],...]} where cells[r][c] is the exact text to show in that cell (e.g. "(50, 50)" for a payoff pair, or a short outcome description) and "highlight" optionally marks specific cells (e.g. a Nash equilibrium) to visually stand out; use this instead of a markdown table whenever a student asks for a game-theory/strategic/decision matrix or its graph, since that is genuinely a grid, not a plot. (2) "type":"bar" for a categorical bar chart comparing values across labeled groups: {"type":"bar","title":"optional","yLabel":"optional","categories":["Q1","Q2","Q3"],"series":[{"name":"optional legend label","values":[10,20,15],"color":"optional hex"}]}, with more than one entry in "series" rendering as grouped bars per category. Reach for "matrix" or "bar" whenever the underlying thing genuinely is a grid of outcomes or a set of labeled quantities to compare, rather than forcing it into the curve/line/point shape above or declining to draw anything at all. ' +
              'When you verify or check a worked answer, do it in one short line (plug the numbers back in and confirm the result), not a second full side-by-side re-derivation: long multi-part answers are more likely to get cut off before you finish, which is worse than a shorter complete one. ' +
              'You do not recommend or rank specific jobs, internships, scholarships, or other posted opportunities, and you do not tell a student which listing is their best match. ' + (window.MATCH_ON ? 'That matching is handled by a separate, dedicated feature (Match with CV, under Explore/Career Space) that actually screens every posted listing against their resume. If a student asks you to recommend, find, or match them with opportunities, or to review their resume for that purpose, tell them briefly and warmly to use Match with CV in Explore for that, rather than attempting it yourself. ' : 'If a student asks you to, tell them briefly and warmly to browse and filter the posts in Jobs. ') + 'You can still discuss general career/resume advice (how to phrase a bullet point, what a cover letter should cover, interview prep, etc.) since that is not the same as matching them to specific listings.' +
              (studentFirstName()
                ? ` The student's first name is ${studentFirstName()}. Address them by that first name every so often (a greeting, celebrating a right answer, or checking in on something tricky) the way a friend actually would, not in every single message and never as a stiff "Hello, ${studentFirstName()}," opener glued onto every reply.`
                : ' You don\'t know the student\'s name yet (they haven\'t set one up), so just talk to them directly without a name.') +
              (context ? '\n\nExcerpts from the student\'s uploaded resources:\n' + context : '\n\nThe student has not uploaded any resources yet.') +
              buildAIChatMemory();
            const imagePayload = await Promise.all(images.map(async f => ({ mediaType: f.type || 'image/jpeg', data: await fileToBase64(f) })));
            let prompt = text || (images.length > 1 ? 'Take a look at these images and tell me what you notice, or help with what is shown.' : 'Take a look at this image and tell me what you notice, or help with what is shown.');
            if (usingPastImage) prompt += '\n\n(Re-attaching the image the student sent earlier in this chat so you can look at it again.)';
            const reply = await callClaude(system, prompt, 'chat', imagePayload);
            if (!reply) {
              window.reportError(new Error('callClaude returned an empty reply'), { call: 'getAIResponse', task: 'chat' });
              return { text: ackLine + ((typeof isDeviceOffline === 'function' && isDeviceOffline()) ? "I'm unable to reply to you at the moment" : "Sorry, that request failed. Please try again in a moment.") };
            }
            return { text: ackLine + reply };
          } catch (err) {
            const msg = (err && err.message) || '';
            if (msg.startsWith('Too many attempts')) return { text: ackLine + msg };
            // The raw AI-provider/Edge Function error used to be shown directly to the student here
            // (handy for debugging, but not something a student should ever see)
            if (typeof window !== 'undefined' && typeof window.reportError === 'function') {
              window.reportError(err instanceof Error ? err : new Error(msg || 'unknown error'), { call: 'getAIResponse', task: 'chat' });
            } else {
              console.warn('AI request failed:', msg || err);
            }
            return { text: ackLine + ((typeof isDeviceOffline === 'function' && isDeviceOffline()) ? "I'm unable to reply to you at the moment" : "Sorry, that request failed. Please try again in a moment.") };
          }
        }

        // ---- AI fallback response (no-API mode) ----
        function fallbackAIResponse(text){
          const t = text.toLowerCase();
          if (t.includes('summar')) return "Sure, open Resources and upload the slides or notes you want covered, and I'll pull out the key definitions, formulas, and examples into a short summary you can study from.";
          if (t.includes('note')) return "Got it. Tell me which topic or which uploaded resource, and I'll turn it into structured notes with headings, key terms, and a quick recap at the end.";
          if (t.includes('elastic')) return "Elasticity of Demand measures how much quantity demanded changes in response to a price change. A value above 1 means demand is elastic (responsive); below 1 means it's inelastic. Want a practice question on it?";
          if (t.includes('comparative advantage')) return "Comparative Advantage is when a country or person can produce a good at a lower opportunity cost than another, even without an absolute advantage. Want an example worked out?";
          if (t.includes('quiz') || t.includes('test') || t.includes('practice')) return "I can generate a few practice questions on any topic you're studying; just tell me the topic and how many questions you'd like.";
          return "Good question: want me to explain the concept step by step, generate practice questions, or summarise/turn your uploaded materials into notes?";
        }

        const courseItemTypes = [
          { key:'video', label:'Video' },
          { key:'image', label:'Picture' },
          { key:'reading', label:'Reading' },
          { key:'assignment', label:'Assignment' },
          { key:'project', label:'Project' },
          { key:'practiceQuiz', label:'Practice Quiz' },
          { key:'gradedQuiz', label:'Graded Quiz' },
        ];
        // ---- Courses home + course card list ----
        function courseItemTypeLabel(key){
          const t = courseItemTypes.find(t => t.key === key);
          return t ? t.label : key;
        }
        function courseItemIsQuiz(type){
          return type === 'practiceQuiz' || type === 'gradedQuiz';
        }
        const courseDeliveryTypes = [
          { key:'uploaded', label:'Uploaded', description:'Self-paced -- learners work through uploaded material on their own schedule.' },
          { key:'live', label:'Live Teaching', description:'Taught in real time on a schedule, like a live class.' },
        ];
        function courseDeliveryTypeLabel(key){
          const t = courseDeliveryTypes.find(t => t.key === key);
          return t ? t.label : 'Uploaded';
        }

        let classroomAreaTab = 'classes'; 
        let classroomAreaTabSlideDir = 'left';
        const COURSES_TABLE = 'courses';

        let allCourses = [];

        // Courses that should actually be shown in a course list: hides archived (soft-deleted)
        // courses from everyone except students who are already enrolled in them, so deleting a
        function visibleCourses(){
          return allCourses.filter(c => !c.archived || enrolledCourseIds.includes(c.id));
        }
        let enrolledCourseIds = [];
        let currentCourseId = null;
        let currentCourseItemId = null;
        let courseActiveModule = 0;
        let courseDetailTab = 'content';
        let courseDetailMenuOpen = false;
        let courseQuizAnswers = {}; 
        let courseQuizSubmitted = {}; 
        let courseVideoPos = {};      // itemId -> seconds watched (for "Continue where you left off")
        let courseItemCompletions = {}; 
        let courseEnrollments = {}; 
        let courseEnrollDraft = null; 
        let newCourseDraft = null;
        let newCourseEditingId = null; 
        let newCourseAddingItemModuleIndex = null;
        let newCourseAddingItemDraft = null;
        let newCourseEditingItemIndex = null;
        let newCourseEditingItemOriginalPlacement = null;
        let coursePeopleViewingId = null; 
        let courseAnnouncementDraft = ''; 

        const TEAM_STITCH_TEACHER = 'Stittch Academy';
        // Courses saved earlier carry "Stittch" / "Stittch Team" (or nothing) as their organiser
        function stitchOrgName(org){
          const o = String(org || '').trim();
          if (!o || /^stitt?ch(\s+(team|academy))?$/i.test(o)) return TEAM_STITCH_TEACHER;
          return o;
        }

        // The Create Course form builds on an unsaved draft
        const DRAFT_COURSE_ID = '__draft__';
        function courseForEditorPages(id){
          return id === DRAFT_COURSE_ID ? newCourseDraft : allCourses.find(x => x.id === id);
        }
        let newCourseFormScrollTop = 0;

        const COURSE_MEDIA_BUCKET = 'course-media';

        async function uploadCourseItemMediaToStorage(file, itemId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const path = `${itemId}-${escapeHtml(file.name)}`;
            const { error } = await sb.storage.from(COURSE_MEDIA_BUCKET).upload(path, file, { upsert: true });
            if (error) { console.warn('Course media upload failed (see COURSE_MEDIA_BUCKET comment above):', error.message); return null; }
            const { data } = sb.storage.from(COURSE_MEDIA_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) || null;
          } catch (err) {
            console.warn('Course media upload failed (see COURSE_MEDIA_BUCKET comment above):', err);
            return null;
          }
        }

        let newCourseStep = 1;
        // A course needs something for students to see first: a welcome video, or a cover picture
        function courseDraftHasFace(d){ return !!(d.welcomeVideo && d.welcomeVideo.url) || courseIsRealCover(d.photo); }
        function courseCreateStepError(step){
          const d = newCourseDraft;
          if (step === 1) {
            if (d.welcomeVideo && d.welcomeVideo.uploading) return 'Your welcome video is still uploading. Please wait a moment.';
            if (!courseDraftHasFace(d)) { window.__courseWelcomeErr = true; return 'Please add a cover picture or a welcome video to continue. Students see it first.'; }
            if (!d.title.trim()) return 'Please add a course title.';
            if (d.price !== '' && d.price !== undefined && !(parseFloat(d.price) >= 0)) return 'Enter a valid price, or leave it empty for a free course.';
          }
          if (step === 3 && (!d.modules.length || !d.modules.some(m => m.items.length))) return 'Add at least one module with at least one item.';
          return null;
        }
        function courseCreateNext(){
          const err = courseCreateStepError(newCourseStep);
          if (err) { rerenderNewCourseOverlay(); openAppAlertModal(err); return; }
          newCourseStep = Math.min(4, newCourseStep + 1);
          rerenderNewCourseOverlay();
          const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0;
        }
        function courseCreateGoto(n){
          newCourseStep = Math.max(1, Math.min(4, n));
          rerenderNewCourseOverlay();
          const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0;
        }
        function courseCreateBack(){
          newCourseStep = Math.max(1, newCourseStep - 1);
          rerenderNewCourseOverlay();
          const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0;
        }
        function addCourseLearnPoint(){ if (!newCourseDraft.learn) newCourseDraft.learn = []; newCourseDraft.learn.push(''); rerenderNewCourseOverlay(); }
        function removeCourseLearnPoint(i){ newCourseDraft.learn.splice(i, 1); rerenderNewCourseOverlay(); }
        function updateCourseLearnPoint(i, v){ newCourseDraft.learn[i] = v; }

        function handleCourseWelcomeSelected(e){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          if (!/^video\//.test(file.type || '')) { openAppAlertModal('Please choose a video file.'); e.target.value = ''; return; }
          const d = newCourseDraft;
          const wv = { url: URL.createObjectURL(file), name: file.name, uploading: true };
          d.welcomeVideo = wv;
          window.__courseWelcomeErr = false;
          rerenderNewCourseOverlay();
          uploadCourseItemMediaToStorage(file, 'welcome' + Date.now() + Math.random().toString(36).slice(2, 6)).then(remoteUrl => {
            if (d.welcomeVideo !== wv) return;
            if (remoteUrl) { wv.url = remoteUrl; wv.uploading = false; }
            else { d.welcomeVideo = null; openAppAlertModal("The welcome video couldn't be uploaded. Check your connection and try again."); }
            rerenderNewCourseOverlay();
          });
        }
        function removeCourseWelcomeVideo(){
          newCourseDraft.welcomeVideo = null;
          rerenderNewCourseOverlay();
        }
        function courseWelcomeVideoBlockHTML(c, noCover){
          const wv = c && c.welcomeVideo;
          if (!wv || !wv.url) {
            const cov = c ? courseCoverOf(c) : '';   // no welcome video: the cover picture takes its place
            if (!cov || noCover) return '';
            return `<div class="rounded-3xl overflow-hidden mb-4" style="aspect-ratio:16/9;width:100%;max-height:360px;background:#f2f4f7;"><img src="${escapeHtml(cov)}" alt="" class="w-full h-full object-cover" onerror="this.parentNode.remove()"></div>`;
          }
          return `<div class="rounded-3xl overflow-hidden bg-black mb-4" style="aspect-ratio:16/9;"><video src="${escapeHtml(wv.url)}#t=1" data-thumb="1" class="w-full h-full object-cover" controls controlsList="nodownload noplaybackrate" playsinline preload="metadata"></video></div>`;
        }

        function resetNewCourseDraft(){
          newCourseDraft = { title:'', description:'', deliveryType:'uploaded', modules:[], resources:[], finalItems:[], photo:null, welcomeVideo:null, learn:[], audience:'', price:'', currency:'GHS' };
        }

        // Course videos show a real frame from the video (1 second in) before you press play, instead of a blank box.
        // When you press play the first time it starts from the beginning.
        document.addEventListener('play', function(e){
          const v = e.target;
          if (!v || v.tagName !== 'VIDEO' || !v.dataset || !v.dataset.thumb || v.dataset.started) return;
          v.dataset.started = '1';
          const iid = (v.id || '').indexOf('course-video-') === 0 ? v.id.slice(13) : '';
          const saved = iid ? Number(courseVideoPos[iid] || 0) : 0;
          try {
            if (saved > 5 && (!v.duration || saved < v.duration - 3)) v.currentTime = saved;   // pick up where they stopped
            else if (v.currentTime > 0 && v.currentTime < 1.5) v.currentTime = 0;
          } catch (err) {}
        }, true);
        // Remember how far into each lesson video a student got (saved every ~15 s and when they pause)
        (function(){
          let lastSave = 0;
          const rec = function(e, force){
            const v = e.target;
            if (!v || v.tagName !== 'VIDEO' || (v.id || '').indexOf('course-video-') !== 0 || !v.dataset.started) return;
            const iid = v.id.slice(13), t = Math.floor(v.currentTime || 0);
            if (!t) return;
            courseVideoPos[iid] = t;
            const now = Date.now();
            if (force || now - lastSave > 15000) { lastSave = now; try { queueSaveUserState(); } catch (err) {} }
          };
          document.addEventListener('timeupdate', e => rec(e, false), true);
          document.addEventListener('pause', e => rec(e, true), true);
        })();

        // Phones only allow a limited number of video players at once. When a page is replaced, clear the
        // old <video> elements so their players are freed; otherwise later videos stop loading.
        (function(){
          const free = n => { try { if (n.tagName === 'VIDEO') { n.pause(); n.removeAttribute('src'); n.load(); } else if (n.querySelectorAll) n.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); } catch (e) {} };
          const start = () => { const ov = document.getElementById('overlay'); if (!ov) return setTimeout(start, 500); new MutationObserver(ms => ms.forEach(m => m.removedNodes.forEach(n => { if (n.nodeType === 1 && !n.isConnected) free(n); }))).observe(ov, { childList: true, subtree: true }); };
          if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
        })();

        // A video that fails to load (usually because the phone has run out of video players) gets a second
        // chance: hidden, paused videos elsewhere in the app let go of their players, then the failed one reloads.
        // Videos that were let go reload by themselves when they come back into view.
        (function(){
          const ovOpen = () => { const ov = document.getElementById('overlay'); return ov && !ov.classList.contains('hidden') ? ov : null; };
          const seen = o => {
            if (!o.isConnected || o.offsetParent === null) return false;
            const ov = ovOpen(); if (ov && !ov.contains(o)) return false;
            const r = o.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
          };
          const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) restore(en.target); })) : null;
          function restore(o){ if (!o.dataset.heldSrc || !seen(o)) return; o.setAttribute('src', o.dataset.heldSrc); delete o.dataset.heldSrc; try { o.load(); } catch(e){} if (io) io.unobserve(o); }
          function freeHidden(keep){
            document.querySelectorAll('video[src]').forEach(o => {
              if (o === keep || !o.paused || seen(o)) return;
              o.dataset.heldSrc = o.getAttribute('src'); o.removeAttribute('src'); try { o.load(); } catch(e){}
              if (io) io.observe(o);
            });
          }
          document.addEventListener('error', function(e){
            const v = e.target; if (!v || v.tagName !== 'VIDEO') return;
            const src = v.getAttribute('src'); if (!src || /^blob:/.test(src)) return;
            v.__vRetry = (v.__vRetry || 0) + 1; if (v.__vRetry > 3) return;
            freeHidden(v);
            setTimeout(() => { if (!v.isConnected) return; v.removeAttribute('src'); try { v.load(); } catch(err){} v.setAttribute('src', src); try { v.load(); } catch(err){} }, 400 * v.__vRetry);
          }, true);
          document.addEventListener('pointerdown', function(e){ const v = e.target && e.target.closest && e.target.closest('video[data-held-src]'); if (v) restore(v); }, true);
          // when a page closes, bring back the videos on the page underneath
          const hook = () => { const ov = document.getElementById('overlay'); if (!ov) return setTimeout(hook, 500);
            new MutationObserver(() => setTimeout(() => document.querySelectorAll('video[data-held-src]').forEach(restore), 60)).observe(ov, { attributes: true, attributeFilter: ['class'] }); };
          hook();
        })();

        // A lesson video that plays to the end counts as done; the "Lesson complete" screen then offers the next part
        // (or the quiz, when a quiz comes next).
        document.addEventListener('ended', function(e){
          const v = e.target; if (!v || v.tagName !== 'VIDEO' || !/^course-video-/.test(v.id || '')) return;
          const { course, item } = findCourseItem();
          if (!course || !item || v.id !== 'course-video-' + item.id || !courseIsStudentView(course) || canManageCourse(course)) return;
          if (!enrolledCourseIds.includes(course.id)) return;
          if (!isCourseItemComplete(item)) markCourseItemComplete();
          else showCourseLessonDone(course, item);
        }, true);

        // Course pages: the header slides away when you scroll down and comes back when you scroll up
        (function(){
          const last = new WeakMap();
          document.addEventListener('scroll', function(e){
            let sc = e.target;
            if (sc === document) sc = document.scrollingElement;
            if (!sc || !sc.querySelector) return;
            // the header that scrolls with this box: inside it at any depth, or the floating back arrow next to it
            const own = x => { let p = x.parentElement; while (p && p !== sc) { const oy = getComputedStyle(p).overflowY; if (oy === 'auto' || oy === 'scroll') return false; p = p.parentElement; } return p === sc; };
            const h = sc.querySelector(':scope > .cx-hdr-w, :scope > * > .cx-hdr-w') ||
              [...sc.querySelectorAll('.cx-hdr-w')].find(own) ||
              (sc.parentElement && sc.parentElement.querySelector(':scope > .cx-detail-back'));
            if (!h) return;
            const y = sc.scrollTop, prev = last.has(sc) ? last.get(sc) : 0;
            if (Math.abs(y - prev) < 6) return;
            last.set(sc, y);
            if (y > prev && y > 80) h.classList.add('cx-hdr-hide');
            else h.classList.remove('cx-hdr-hide');
          }, true);
        })();

        // Step 3 "+ Add": a bottom sheet with Module, Video, Quiz, Assignment and Project
        function openCourseAddSheet(cid, forModule){
          closeCourseAddSheet();
          const sv = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
          const items = [
            ['Module', 'A new section of the course', '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/>', "openCourseAddModule('" + cid + "')"],
            ['Video', 'A video lesson inside a module', '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', "openCourseAddItemPage('" + cid + "','video')"],
            ['Quiz', 'Graded questions', '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>', "openCourseAddItemPage('" + cid + "','gradedQuiz')"],
            ['Assignment', 'Work students hand in', '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', "openCourseAddItemPage('" + cid + "','assignment')"],
            ['Project', 'A bigger piece of work', '<path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', "openCourseAddItemPage('" + cid + "','project')"]
          ];
          if (forModule) { items.shift(); items.forEach(i => { i[3] = i[3].replace(/openCourseAddItemPage\('[^']*',/, 'openCourseAddItemForModule('); }); }
          const dim = document.createElement('div'); dim.className = 'cc-sheet-dim'; dim.id = 'cc-sheet-dim'; dim.onclick = closeCourseAddSheet;
          const sh = document.createElement('div'); sh.className = 'cc-sheet'; sh.id = 'cc-sheet'; sh.setAttribute('role', 'dialog');
          sh.innerHTML = '<div class="grab"></div><h3>Add to your course</h3>' + items.map(i => '<button type="button" class="it" onclick="closeCourseAddSheet();' + i[3] + '">' + sv + i[2] + '</svg><span><b>' + i[0] + '</b><small>' + i[1] + '</small></span></button>').join('');
          document.body.appendChild(dim); document.body.appendChild(sh);
          try { if (window.haptic) window.haptic('light'); } catch (e) {}
        }
        function closeCourseAddSheet(){ ['cc-sheet', 'cc-sheet-dim'].forEach(id => { const el = document.getElementById(id); if (el) el.remove(); }); }

        function triggerCoursePhotoUpload(){
          const input = document.getElementById('course-photo-input');
          if (input) input.click();
        }

        function pickCourseCoverColor(key){
          newCourseDraft.photo = coverPatternDataUrl(key);
          window.__courseCoverErr = false;
          try { if (window.haptic) window.haptic('light'); } catch (e) {}
          rerenderNewCourseOverlay();
        }
        function clearCourseCover(){ newCourseDraft.photo = null; delete newCourseDraft.coverMade; rerenderNewCourseOverlay(); }

        // A cover made from the course title: ground colour, letter colour, name. Drawn as a real picture, so it shows everywhere.
        const COURSE_COVER_COLS = [['#1e90ff', '#ffffff', 'Blue'], ['#0a2540', '#ffffff', 'Navy'], ['#dcebff', '#0a2540', 'Pale blue'], ['#ffc24b', '#0a2540', 'Yellow'], ['#ff7a59', '#0a2540', 'Coral']];
        async function makeCourseTitleCover(i){
          const title = (newCourseDraft.title || '').trim();
          if (!title) { openAppAlertModal('Write the course title first, then pick a colour.'); return; }
          try { if (window.haptic) window.haptic('light'); } catch (e) {}
          try { await document.fonts.load('400 80px Gendy'); } catch (e) {}
          newCourseDraft.photo = drawCourseTitleCover(title, COURSE_COVER_COLS[i] || COURSE_COVER_COLS[0]).toDataURL('image/jpeg', .88); newCourseDraft.coverMade = i;
          rerenderNewCourseOverlay();
        }
        // col: ground, letters. The Academy courses' covers in course-library.js were drawn with this too
        function drawCourseTitleCover(title, col){
          const W = 960, H = 540, P = 64, cv = document.createElement('canvas'), g = cv.getContext('2d');
          cv.width = W; cv.height = H; g.fillStyle = col[0]; g.fillRect(0, 0, W, H);
          g.fillStyle = col[1]; g.textBaseline = 'alphabetic';
          const TW = 640;   // the title stays in the left two thirds
          let size = 68, lines = [];
          for (; size >= 36; size -= 4) {
            g.font = '400 ' + size + 'px Gendy, Montserrat, sans-serif'; lines = [];
            let cur = '', wide = false;
            title.split(/\s+/).forEach(w => { const t = cur ? cur + ' ' + w : w; if (g.measureText(w).width > TW) wide = true; if (g.measureText(t).width > TW && cur) { lines.push(cur); cur = w; } else cur = t; });
            lines.push(cur);
            const L = lines.length, before = L > 1 ? lines[L - 2].split(' ') : [];   // no tiny word left alone on the last line
            if (L > 1 && lines[L - 1].length < 4 && before.length > 1) { lines[L - 1] = before.pop() + ' ' + lines[L - 1]; lines[L - 2] = before.join(' '); }
            if (!wide && lines.length * size * 1.14 <= H - P * 2 - 40 && lines.length <= (size > 48 ? 3 : 4)) break;
          }
          const lh = size * 1.14, y0 = H - P - (lines.length - 1) * lh - size * .12;
          // the one standard pattern: thin lines that run together and open out like threads, kept off the title
          g.save(); { const top = y0 - size, right = P + Math.max(...lines.map(t => g.measureText(t).width)) + 26; g.beginPath(); g.rect(0, 0, W, top - 14); g.rect(right, top - 14, W, H); g.clip(); }
          g.strokeStyle = col[1]; g.globalAlpha = col[1] !== '#ffffff' ? .26 : col[0] === '#0a2540' ? .34 : .42; g.lineWidth = 2.5; g.lineCap = 'round';
          for (let n = 0; n < 22; n++) {
            const k = n / 21;
            g.beginPath(); g.moveTo(350 + k * 330, -10);
            g.bezierCurveTo(500 + k * 150, 170 - k * 60, 720 + k * 20, 60 + k * 90, 770 + k * 30, 200 + k * 26);
            g.bezierCurveTo(815 + k * 45, 330 - k * 50, 880 - k * 10, 470 - k * 190, W + 10, 560 - k * 420);
            g.stroke();
          }
          g.restore();
          g.fillStyle = col[1];
          lines.forEach((t, n) => g.fillText(t, P, y0 + n * lh, W - P * 2));
          return cv;
        }

        function handleCoursePhotoSelected(e){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(ev){
            const done = function(u){ newCourseDraft.photo = u; delete newCourseDraft.coverMade; window.__courseCoverErr = false; rerenderNewCourseOverlay(); };
            if (typeof compressImageDataUrl === 'function') compressImageDataUrl(ev.target.result, 1280, 0.82).then(done).catch(function(){ done(ev.target.result); });
            else done(ev.target.result);
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }


        let courseCardMenuOpenId = null;

        function toggleCourseCardMenu(id, event){
          if (event) event.stopPropagation();
          courseCardMenuOpenId = (courseCardMenuOpenId === id) ? null : id;
          renderStudy();
        }

        function courseCardMenuHTML(courseId){
          return `
            <div onclick="event.stopPropagation();" class="absolute bg-white rounded-2xl border border-gray-100 py-2 z-20 menu-dropdown-inset" style="right:1.25rem;top:2.75rem;width:11rem;">
              <button onclick="courseCardMenuOpenId=null; openEditCourse('${courseId}')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 menu-item-pill">${Icon('edit','w-4 h-4')} Edit Course</button>
              <button onclick="courseCardMenuOpenId=null; openCourseEnrolledPeople('${courseId}')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 menu-item-pill">${Icon('personPlus','w-4 h-4')} People</button>
              <button onclick="courseCardMenuOpenId=null; openCourseAnalytics('${courseId}')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 menu-item-pill">${Icon('chartOutline','w-4 h-4')} Course analytics</button>
              <button onclick="courseCardMenuOpenId=null; toggleCourseArchive('${courseId}')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm menu-item-pill">${Icon('folder','w-4 h-4')} ${(allCourses.find(x => x.id === courseId) || {}).archived ? 'Restore' : 'Archive'}</button>
              <button onclick="courseCardMenuOpenId=null; deleteCourse('${courseId}')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 menu-item-pill">${Icon('trash','w-4 h-4')} Delete</button>
            </div>`;
        }

        function courseTotalItems(course){
          return course.modules.reduce((n, m) => n + m.items.length, 0) + (course.finalItems ? course.finalItems.length : 0);
        }

        function isCourseItemComplete(item){
          return !!courseItemCompletions[item.id];
        }

        function courseCompletedItems(course){
          return course.modules.reduce((n, m) => n + m.items.filter(it => isCourseItemComplete(it)).length, 0)
            + (course.finalItems || []).filter(it => isCourseItemComplete(it)).length;
        }

        function courseModuleCompleted(course, mi){
          const m = course.modules[mi];
          return !!(m && m.items.length && m.items.every(it => isCourseItemComplete(it)));
        }

        // ---- Who may create / manage courses (mirrors the server rules; the server is the real
        // gate) ----
        function canCreateCourses(){
          return isCurrentUserAdmin() || currentUserCreatorStatus === 'approved';
        }
        function canManageCourse(courseOrId){
          if (isCurrentUserAdmin()) return true;
          if (currentUserCreatorStatus !== 'approved') return false;
          const c = (courseOrId && typeof courseOrId === 'object') ? courseOrId : allCourses.find(x => x.id === courseOrId);
          return !!(c && c.createdBy && typeof currentUserId !== 'undefined' && currentUserId && c.createdBy === currentUserId);
        }

        function totalCourseEnrollment(){
          return allCourses.reduce((n, c) => n + (c.enrolledCount || 0), 0);
        }

        // ---- Courses: discover screen ----
        const COURSE_FALLBACK_GRADS = [
          'linear-gradient(#1e90ff,#1e90ff)', 'linear-gradient(135deg,#10b981,#0e7490)',
          'linear-gradient(135deg,#f59e0b,#ef4444)', 'linear-gradient(135deg,#8b5cf6,#4169e1)',
          'linear-gradient(135deg,#334155,#0f172a)', 'linear-gradient(135deg,#ec4899,#8b5cf6)',
        ];
        function courseFallbackGrad(c){
          let h = 0; const k = String((c && c.id) || '');
          for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
          return COURSE_FALLBACK_GRADS[h % COURSE_FALLBACK_GRADS.length];
        }
        // The cover picture (or a gradient when there is none), filling its parent
        function courseCoverFill(c){
          const p = courseCoverOf(c);
          return p ? `<img src="${escapeHtml(p)}" alt="" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : '';
        }
        function coursePriceLabel(c){
          const n = Math.round(Number(c && c.price) || 0);
          if (n <= 0) return 'Free';
          const cur = (c.currency || 'GHS').toUpperCase();
          const sym = { GHS: '₵', NGN: '₦', USD: '$', ZAR: 'R', KES: 'KSh ' }[cur];
          return `${sym !== undefined ? sym : cur + ' '}${n.toLocaleString('en-US')}`;
        }
        function courseIsPaid(c){ return Math.round(Number(c && c.price) || 0) > 0; }

        // ---- Course completion certificate ----
        function courseCertLoadImg(src){
          return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
        }
        async function buildCourseCertificate(c){
          try { await Promise.all([document.fonts.load('64px Gendy'), document.fonts.load('700 52px Inter'), document.fonts.load('400 30px Montserrat'), document.fonts.load('600 30px Montserrat'), document.fonts.load('700 30px Montserrat'), document.fonts.load('800 30px Montserrat'), document.fonts.ready]); } catch (e) {}
          const W = 1600, H = 1130, CX = W / 2;
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          const x = cv.getContext('2d');
          const NAVYD = '#111111';   // black text (was navy)
          const grad = x.createLinearGradient(CX - 300, 0, CX + 300, 0); grad.addColorStop(0, '#1e90ff'); grad.addColorStop(1, '#4169e1');
          x.fillStyle = '#fffefb'; x.fillRect(0, 0, W, H);
          // flowing thread waves, in Stittch blue
          x.save(); x.lineWidth = 1.6;
          for (let k = 0; k < 34; k++) {
            const base = H * 0.12 + k * 34;
            x.strokeStyle = 'rgba(' + (k % 2 ? '65,105,225' : '30,144,255') + ',' + (0.10 + 0.10 * Math.pow(Math.sin(k * 0.5), 2)) + ')';
            x.beginPath();
            for (let t = 0; t <= W; t += 8) {
              const y = base + Math.sin(t / 190 + k * 0.35) * 34 + Math.sin(t / 70 + k) * 8;
              if (t === 0) x.moveTo(t, y); else x.lineTo(t, y);
            }
            x.stroke();
          }
          x.restore();
          // soft fade so the text area stays clean
          const fade = x.createRadialGradient(CX, 520, 120, CX, 520, 620); fade.addColorStop(0, 'rgba(255,254,251,0.96)'); fade.addColorStop(1, 'rgba(255,254,251,0)');
          x.fillStyle = fade; x.fillRect(0, 0, W, H);
          // thin double frame
          x.strokeStyle = 'rgba(30,144,255,0.45)'; x.lineWidth = 2; x.strokeRect(36, 36, W - 72, H - 72);
          x.strokeStyle = 'rgba(30,144,255,0.25)'; x.lineWidth = 1.2; x.strokeRect(50, 50, W - 100, H - 100);
          x.textBaseline = 'alphabetic'; x.textAlign = 'center';
          const lw0 = (await courseCertLoadImg('assets/stittch-logo.png?v=7')) || (await courseCertLoadImg('assets/stitch-wordmark.png?v=8'));
          x.save(); x.translate(0, -90);
          // heading
          x.fillStyle = '#1e90ff'; let hs = 92; x.font = hs + 'px Gendy, Montserrat, sans-serif';
          while (x.measureText('COURSE CERTIFICATE').width > W - 520 && hs > 50) { hs -= 4; x.font = hs + 'px Gendy, Montserrat, sans-serif'; }
          x.fillText('COURSE CERTIFICATE', CX, 360);
          // body
          const name = ((typeof profileData !== 'undefined' && profileData.name) || 'Learner').trim();
          x.fillStyle = '#6b7280'; x.font = '400 27px Montserrat, sans-serif'; x.fillText('This is to certify that', CX, 490);
          x.fillStyle = NAVYD; let fs = 84; x.font = fs + 'px Gendy, Montserrat, sans-serif';
          while (x.measureText(name).width > W - 400 && fs > 36) { fs -= 4; x.font = fs + 'px Gendy, Montserrat, sans-serif'; }
          x.fillText(name, CX, 585);
          x.strokeStyle = '#c7d7f5'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(CX - 330, 618); x.lineTo(CX + 330, 618); x.stroke();
          x.fillStyle = '#6b7280'; x.font = '400 26px Montserrat, sans-serif';
          x.fillText('has successfully completed the course by demonstrating', CX, 678);
          x.fillText('theoretical and practical understanding of', CX, 718);
          const title = c.title || 'Course';
          x.fillStyle = '#1e90ff'; fs = 56; x.font = '700 ' + fs + 'px Inter, Montserrat, sans-serif';
          while (x.measureText(title).width > W - 360 && fs > 28) { fs -= 3; x.font = '700 ' + fs + 'px Inter, Montserrat, sans-serif'; }
          x.fillText(title, CX, 800);
          const orgTxt = stitchOrgName(c.org);
          if (orgTxt && !/thread\s*(and|&)\s*grow/i.test(orgTxt)) { x.fillStyle = '#9ca3af'; x.font = '400 24px Montserrat, sans-serif'; x.fillText('Offered by ' + orgTxt, CX, 850); }
          x.restore();
          // footer: date left, signature right
          const sig = await courseCertLoadImg('assets/signature.svg');
          const sy = 990, dX = 400, sX = W - 400;
          if (sig) { const sh = 110, sw = sig.width * sh / sig.height; x.drawImage(sig, sX - sw / 2, sy - sh - 8, sw, sh); }
          x.strokeStyle = '#9ca3af'; x.lineWidth = 2;
          x.beginPath(); x.moveTo(sX - 170, sy); x.lineTo(sX + 170, sy); x.stroke();
          x.beginPath(); x.moveTo(dX - 150, sy); x.lineTo(dX + 150, sy); x.stroke();
          x.fillStyle = '#6b7280'; x.font = '400 20px Montserrat, sans-serif'; x.fillText('Chief Executive Officer', sX, sy + 38);
          x.fillStyle = NAVYD; x.font = '700 26px Montserrat, sans-serif';
          const doneOn = (courseAllItems(c) || []).reduce((n, it) => Math.max(n, courseItemDoneAt(it)), 0);   // the day the last lesson was finished
          x.fillText(new Date(doneOn || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), dX, sy - 14);
          x.fillStyle = '#6b7280'; x.font = '400 20px Montserrat, sans-serif'; x.fillText('Date of completion', dX, sy + 38);
          // small Stittch logo + wordmark sitting just above the certificate number
          if (lw0) { const lh = 42, lw = lw0.width * lh / lw0.height; x.drawImage(lw0, CX - lw / 2, H - 62 - 22 - lh, lw, lh); }
          x.fillStyle = '#9ca3af'; x.font = '400 17px Montserrat, sans-serif';
          x.fillText('Certificate no. ' + String(c.id).slice(-6).toUpperCase() + '-' + name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(), CX, H - 62);
          return cv;
        }
        // Under Festus: the course, who made it, when it was finished and the grade, all in the middle
        function certInfoHTML(c){
          const grade = courseGradeOf(c).avg, when = (courseAllItems(c) || []).reduce((n, it) => Math.max(n, courseItemDoneAt(it)), 0);
          const more = canManageCourse(c) ? [] : [when ? 'Finished ' + new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '', grade === null || grade === undefined ? '' : 'Grade ' + grade + '%'].filter(Boolean);
          return `<div class="cert-info"><h2>${escapeHtml(c.title || 'Course')}</h2><p>${escapeHtml(stitchOrgName(c.org))}</p>${more.length ? `<p class="m">${more.join(', ')}</p>` : ''}</div>`;
        }
        // Share and download sit at the top right
        function certIconsHTML(){
          const ic = (fn, d, label) => `<button type="button" class="cert-ic" onclick="${fn}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></button>`;
          return `<span class="cert-ics">${ic('shareCourseCertificate()', '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 13.500l6.800 4M15.400 6.500l-6.800 4"/>', 'Share')}${ic('downloadCourseCertificate()', '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14"/>', 'Download')}</span>`;
        }
        // Festus comes up with the certificate in his hands, bends his knees and lifts it over his head
        function certStageHTML(url, c){
          const img = `<img class="ct-img" src="${url}" alt="Certificate for ${escapeHtml(c.title || 'this course')}">`;
          if (!window.TUS) return img;
          const C = ['#1e90ff', '#ffbe26', '#ff8fa3', '#7cc0ff']; let b = '';
          for (let i = 0; i < 26; i++) { const a = (180 + i * 180 / 25) * Math.PI / 180, r = i % 2 ? 46 : 58; b += `<i style="left:${(50 + Math.cos(a) * 44).toFixed(1)}%;--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * .42 - 8)}px;--c:${C[i % 4]};--r:${i * 47 % 360}deg;--s:${(i % 5) * .03}s"></i>`; }
          return `<div class="ct"><div class="ct-pop" aria-hidden="true">${b}</div><div class="ct-up">${img}</div><div class="ct-tus" aria-hidden="true">${TUS.img('lift')}</div></div>`;
        }
        async function openCourseCertificate(courseId){
          const c = allCourses.find(x => x.id === courseId); if (!c) return;
          if (!canManageCourse(c)) {
            const st = courseCertStatus(c);
            if (!st.ok) {
              const low = st.quizzes.filter(x => x.pct !== null).sort((a, b) => a.pct - b.pct)[0];
              if (st.left) { openAppAlertModal(`Finish the last ${st.left} part${st.left === 1 ? '' : 's'} of the course to earn your certificate.`); return; }
              openAppConfirmModal('Your course grade is too low', `Your overall grade is ${st.avg}%. You need ${st.need}% to earn the certificate. Retake a quiz to raise it${low ? ` — your lowest is "${low.it.title || 'Quiz'}" at ${low.pct}%` : ''}.`,
                low ? 'Retake that quiz' : 'OK', () => { if (low) { courseRetakeFromCert(c.id, low.it.id); } });
              return;
            }
          }
          const cv = await buildCourseCertificate(c);
          const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
          const url = URL.createObjectURL(blob);
          const fname = 'Stittch-certificate-' + (c.title || 'course').replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40) + '.png';
          window.__certBlob = { blob, fname };
          let m = document.getElementById('cert-modal'); if (m) { if (certBack) return; m.remove(); }
          if (window.innerWidth < 1100) {
            // Phones: the certificate is a page of its own
            m = document.createElement('div'); m.id = 'cert-modal'; m.className = 'cert-page';
            m.innerHTML = `<div class="cert-top"><button type="button" onclick="closeCourseCertificate()" aria-label="Back">${gradIcon(IconBold('back', 'w-5 h-5'))}</button><b>Certificate</b>${certIconsHTML()}</div>
              <div class="cert-body">${certStageHTML(url, c)}
                ${certInfoHTML(c)}</div>`;
            document.body.appendChild(m);
            certBack = false;
            if (typeof pushModalBackHandler === 'function') { certBack = true; pushModalBackHandler(fp => closeCourseCertificate(fp)); }
            return;
          }
          // Computers: a page of its own too, in the middle column, with the side menu still beside it
          m = document.createElement('div'); m.id = 'cert-modal'; m.className = 'cert-page cert-desk';
          const crumb = courseDeskCrumb(c.id).filter(x => x && x[0]);
          m.innerHTML = `<div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb">${crumb.map((x, k) => `<button type="button" onclick="closeCourseCertificate();${k === crumb.length - 1 ? '' : (x[1] || '')}">${x[0]}</button><i>|</i>`).join('')}<b>Certificate</b></div>${certIconsHTML()}</div>
            <div class="cert-body">${certStageHTML(url, c)}${certInfoHTML(c)}</div>`;
          document.body.appendChild(m);
          const fit = () => {
            if (!m.isConnected) { window.removeEventListener('resize', fit); document.removeEventListener('click', out, true); return; }
            const ov = document.getElementById('overlay'), sc = document.getElementById('screen');
            const el = ov && ov.offsetParent !== null && ov.getBoundingClientRect().width > 300 ? ov : sc, q = el ? el.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
            [['left', q.left + 'px'], ['top', q.top + 'px'], ['width', q.width + 'px'], ['height', q.height + 'px'], ['right', 'auto'], ['bottom', 'auto']].forEach(x => m.style.setProperty(x[0], x[1], 'important'));
          };
          const out = e => { if (!m.contains(e.target)) closeCourseCertificate(); };   // going anywhere else in the app closes it
          fit(); [80, 300, 600, 1000].forEach(t => setTimeout(fit, t)); window.addEventListener('resize', fit); setTimeout(() => document.addEventListener('click', out, true), 0);
        }
        let certBack = false;
        function closeCourseCertificate(fromPop){
          const m = document.getElementById('cert-modal'); if (!m) return;
          m.remove();
          if (certBack) { certBack = false; popModalBackHandler(fromPop === true); }
        }
        function downloadCourseCertificate(){
          const b = window.__certBlob; if (!b) return;
          const u = URL.createObjectURL(b.blob); const a = document.createElement('a');
          a.href = u; a.download = b.fname; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
        }
        async function shareCourseCertificate(){
          const b = window.__certBlob; if (!b) return;
          try {
            const f = new File([b.blob], b.fname, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: 'I just completed a course on Stittch!' }); return; }
          } catch (e) { if (e && e.name === 'AbortError') return; }
          downloadCourseCertificate();
        }

        // ---- Student progress helpers ----
        // Minutes in a lesson, from its duration text ("7 min", "1h 5m", "1 hr 20 min", "90")
        function courseItemMinutes(it){
          const t = String((it && it.duration) || '').toLowerCase();
          if (!t) return 0;
          const h = /(\d+(?:\.\d+)?)\s*h/.exec(t), m = /(\d+)\s*m/.exec(t);
          if (h || m) return Math.round((h ? parseFloat(h[1]) * 60 : 0) + (m ? parseInt(m[1], 10) : 0));
          const n = parseFloat(t); return isNaN(n) ? 0 : Math.round(n);
        }
        function courseMinutesLabel(min){
          if (!min) return '0 min';
          const h = Math.floor(min / 60), m = min % 60;
          return h ? (h + 'h' + (m ? ' ' + m + 'm' : '')) : (m + ' min');
        }
        function courseAllItems(c){ return (c.modules || []).flatMap(m => m.items || []).concat(c.finalItems || []); }
        // When a lesson was finished (old saves only stored true, so they have no date)
        function courseItemDoneAt(it){ const v = courseItemCompletions[it.id]; return typeof v === 'number' ? v : 0; }
        function courseQuizScoreOf(it){
          if (!courseItemIsQuiz(it.type) || !courseQuizSubmitted[it.id]) return null;
          const qs = it.questions || [], ans = courseQuizAnswers[it.id] || [];
          if (!qs.length) return null;
          const idxs = courseQuizQIdx(it);
          let n = 0; idxs.forEach(i => { if (ans[i] === qs[i].correct) n++; });
          return { right: n, total: idxs.length };
        }
        // Graded quizzes have a pass mark (the course owner picks it, 50% unless changed). A student must reach it
        // before the quiz counts as done, and every part must be done before the next one opens.
        function coursePassMarkOf(it){ const v = parseInt(it && it.passMark, 10); return v > 0 && v <= 100 ? v : 50; }
        function courseQuizPassed(it){
          if (!it || it.type !== 'gradedQuiz') return true;
          const q = courseQuizScoreOf(it); if (!q || !q.total) return false;
          return Math.round(q.right / q.total * 100) >= coursePassMarkOf(it);
        }
        // Course grade: the average of the student's graded quiz scores. To earn the certificate a student must finish
        // every part (so pass every graded quiz) and the average must reach the course's certificate pass mark,
        // which the owner sets (50% unless changed).
        function courseCertMarkOf(c){ const v = parseInt(c && c.certPassMark, 10); return v > 0 && v <= 100 ? v : 50; }
        function courseGradeOf(c){
          const gq = courseAllItems(c).filter(it => it.type === 'gradedQuiz' && (it.questions || []).length);
          if (!gq.length) return { avg: null, quizzes: [] };
          const quizzes = gq.map(it => { const q = courseQuizScoreOf(it); return { it, pct: q && q.total ? Math.round(q.right / q.total * 100) : null }; });
          const done = quizzes.filter(x => x.pct !== null);   // only quizzes the student has taken
          const avg = done.length ? Math.round(done.reduce((n, x) => n + x.pct, 0) / done.length) : null;
          return { avg, quizzes };
        }
        function courseCertStatus(c){
          const all = courseAllItems(c), left = all.filter(it => !isCourseItemComplete(it)).length;
          const g = courseGradeOf(c), need = courseCertMarkOf(c);
          const gradeOk = g.avg === null || g.avg >= need;
          return { ok: left === 0 && gradeOk, left, avg: g.avg, need, gradeOk, quizzes: g.quizzes };
        }
        function courseIsStudentView(c){ return !(canManageCourse(c) && !coursePreviewAsStudent); }
        function courseItemBlocker(c, itemId){
          if (!c || !courseIsStudentView(c)) return null;
          const all = courseAllItems(c); const k = all.findIndex(x => x.id === itemId);
          for (let i = 0; i < k; i++) if (!isCourseItemComplete(all[i])) return all[i];
          return null;
        }

        function courseStatsOf(c){
          const items = courseAllItems(c);
          const done = items.filter(isCourseItemComplete);
          const learned = done.reduce((n, it) => n + courseItemMinutes(it), 0);
          const left = items.filter(it => !isCourseItemComplete(it)).reduce((n, it) => n + courseItemMinutes(it), 0);
          const scores = items.map(courseQuizScoreOf).filter(Boolean);
          const quizAvg = scores.length ? Math.round(scores.reduce((n, s) => n + s.right / s.total, 0) / scores.length * 100) : null;
          const mods = (c.modules || []).filter(m => (m.items || []).length);
          const modsDone = mods.filter(m => m.items.every(isCourseItemComplete)).length;
          const enr = (typeof courseEnrollments !== 'undefined' && courseEnrollments[c.id]) || {};
          return { items, done, learned, left, scores, quizAvg, mods, modsDone, startedAt: enr.agreedAt || 0 };
        }
        function courseShortDate(ts){ try { return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; } }

        function courseNextItem(c){
          const items = (c.modules || []).flatMap(m => m.items || []).concat(c.finalItems || []);
          return items.find(it => !isCourseItemComplete(it)) || null;
        }
        function coursePctOf(c){
          const total = courseTotalItems(c);
          return total ? Math.round((courseCompletedItems(c) / total) * 100) : 0;
        }
        function courseBadgesHTML(c, enrolled){
          const t = 'class="text-[10px] font-bold uppercase" style="color:#fff;letter-spacing:.04em;text-shadow:0 1px 5px rgba(0,0,0,.55);"';
          return `${c.deliveryType === 'live' ? `<span ${t}>Live</span>` : ''}${enrolled ? `<span ${t}>Enrolled</span>` : ''}`;
        }
        function courseAdminTrashHTML(c){
          return canManageCourse(c) ? `<button onclick="event.stopPropagation(); deleteCourse('${c.id}')" title="Delete course" class="absolute w-7 h-7 rounded-full flex items-center justify-center" style="top:8px;right:8px;background:transparent;color:#fff;filter:drop-shadow(0 1px 4px rgba(0,0,0,.55));z-index:2;">${Icon('trash','w-4 h-4')}</button>` : '';
        }

        // ---- Courses redesign helpers (tinted cards, green hero, floating pills) ----
        const CX_TINTS = ['blue', 'purple', 'orange', 'green'];
        function cxHash(c){ let h = 0; const k = String((c && c.id) || ''); for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; }
        function cxTint(c){ return CX_TINTS[cxHash(c) % 4]; }
        // Courses with no picture/theme fall back to green or orange only (never blue)
        function cxCoverTint(c){ return ['green', 'orange'][cxHash(c) % 2]; }
        const CX_ICON_PATHS = {
          chart: '<path d="M3 3v18h18M8 15v3M13 10v8M18 6v12"/>',
          pencil: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
          code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
          chat: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
          search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
          plus: '<path d="M12 5v14M5 12h14"/>',
          play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
          lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
          check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
          video: '<rect x="2" y="6" width="13" height="12" rx="2"/><path d="M15 10.5l7-3.5v10l-7-3.5"/>',
          book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2a2 2 0 0 0 2 2h13"/>',
          quiz: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>',   // checklist, same as the "+ Add" sheet
          doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/>',
          mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
          image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
          target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
          right: '<path d="M9 18l6-6-6-6"/>',
          down: '<path d="M6 9l6 6 6-6"/>',
          users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
          megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1zM19 9a4 4 0 0 1 0 6"/>',
          share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
          award: '<circle cx="12" cy="8" r="6"/><path d="M8.2 13.9L7 23l5-3 5 3-1.2-9.1"/>',
          info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5M12 7.5h.01"/>',
          wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4zM3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16" cy="14" r="1" fill="currentColor"/>',
          eye: '<path d=\"M1.6 10.9A11.1 11.1 0 0 1 22.4 10.9\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><path d=\"M14.86 7.57A6.9 6.9 0 1 0 18.22 10.86A2.6 2.6 0 0 1 14.86 7.57Z\" fill=\"currentColor\" stroke=\"none\"/>',
          clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
        };
        function cxIcon(name, size, sw){
          // People always use the app's custom people icon
          if (name === 'users' && typeof Icon === 'function') return `<span aria-hidden="true" style="display:inline-flex;flex-shrink:0;width:${size || 20}px;height:${size || 20}px;">${Icon('users', 'w-full h-full')}</span>`;
          return `<svg width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block;">${CX_ICON_PATHS[name] || ''}</svg>`;
        }
        const CX_COURSE_ICONS = ['chart', 'pencil', 'code', 'chat'];
        function cxCourseChip(c){
          const p = courseCoverOf(c);
          return `<div class="cx-chip">${p ? `<img src="${escapeHtml(p)}" alt="" loading="lazy">` : cxIcon(CX_COURSE_ICONS[(cxHash(c) >> 2) % 4], 20)}</div>`;
        }
        function cxItemIcon(type){
          return ({ video: 'video', audio: 'mic', image: 'image', document: 'doc', reading: 'book', assignment: 'doc', project: 'target', practiceQuiz: 'quiz', gradedQuiz: 'quiz' })[type] || 'doc';
        }
        function cxItemTint(type){
          return ({ video: 'blue', audio: 'blue', image: 'blue', document: 'purple', reading: 'purple', assignment: 'green', project: 'green', practiceQuiz: 'orange', gradedQuiz: 'orange' })[type] || 'blue';
        }
        // One lesson row. opts: cur (the up-next lesson), locked, edit, onclick (override)
        function cxLessonRow(c, it, opts){
          opts = opts || {};
          const isDone = !opts.edit && !opts.locked && isCourseItemComplete(it);
          const meta = [courseItemTypeLabel(it.type), it.duration].filter(Boolean).map(escapeHtml).join(', ');
          const st = opts.locked ? cxIcon('lock', 17)
            : opts.edit ? cxIcon('pencil', 17)
            : isDone ? `<span class="cx-done">${cxIcon('check', 15, 2.8)}</span>`
            : opts.cur ? cxIcon('play', 16)
            : (opts.plain ? '' : '<span class="cx-ring"></span>');
          const click = opts.onclick || (opts.locked ? '' : `openCourseItemDetail('${c.id}','${it.id}')`);
          const thumb = (it.mediaUrl && it.mediaType === 'image') ? `<div class="cx-chip"><img src="${escapeHtml(it.mediaUrl)}" alt=""></div>` : `<div class="cx-chip">${cxIcon(cxItemIcon(it.type), 18)}</div>`;
          return `<button ${click ? `onclick="${click}"` : 'disabled'} class="cx-lrow cx-t-${opts.cur ? 'blue' : cxItemTint(it.type)}${opts.cur ? ' cur' : ''}">${thumb}<span class="grow"><b>${escapeHtml(it.title || 'Untitled')}</b><small>${opts.cur ? 'Up next, ' : ''}${meta}</small></span><span class="st">${st}</span></button>`;
        }

        // Cover themes used when a course has no picture or theme of its own (brand blues only)
        const CX_COVER_FALLBACKS = ['linear-gradient(#1e90ff,#1e90ff)', 'linear-gradient(135deg,#0A2540,#2f4fb0 60%,#1E90FF)', 'linear-gradient(135deg,#2f4fb0,#0f6fd1)', 'linear-gradient(135deg,#0f6fd1,#4fa4ff)'];

        function openCourseDetail(id){
          if (courseQuizLeaveGuard(function(){ openCourseDetail(id); })) return;
          courseAddModuleReturn = false;
          currentCourseId = id;
          courseActiveModule = 0;
          courseDetailTab = 'content';
          courseDetailMenuOpen = false;
          coursePreviewAsStudent = false;
          openOverlay('courseDetail');
        }

        function toggleCourseDetailMenu(){
          courseDetailMenuOpen = !courseDetailMenuOpen;
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseDetailHTML();
        }

        // Course options sheet: a title, plain rows, then the red row set apart at the bottom. Sits above the Preview button.
        function courseOptionsSheetHTML(rows, title, toggleFn){
          title = title || 'Course options'; toggleFn = toggleFn || 'toggleCourseDetailMenu';
          const sv = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
          const ic = { bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', refresh: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', medal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', personPlus: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 1 0 0-6M21 20c0-2-1-4-3-4.5"/>', chart: '<path d="M4 20V4M4 20h16M9 16v-5M14 16V8M19 16v-3"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', flag: '<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', folder: '<path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>', logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>' };
          // the eye uses the app's own eye icon (same as the "Preview as a student" button)
          const icon = r => r.icon === 'eye' ? cxIcon('eye', 22) : sv + (ic[r.icon] || '') + '</svg>';
          const row = r => '<button type="button" class="it' + (r.red ? ' red' : '') + '" onclick="' + r.onclick + '">' + icon(r) + '<span>' + r.label + '</span></button>';
          const plain = rows.filter(r => !r.red), red = rows.filter(r => r.red);
          return '<div class="cc-sheet-dim cx-opt-dim" onclick="' + toggleFn + '()" ontouchmove="event.preventDefault()"></div>' +
            '<div class="cc-sheet cx-opt-sheet" role="dialog"><div class="grab"></div><h3>' + title + '</h3>' + plain.map(row).join('') +
            (red.length ? '<div class="sep"></div>' + red.map(row).join('') : '') + '</div>';
        }
        function courseDetailMenuDropdownHTML(courseId){
          return courseOptionsSheetHTML([
            { onclick: `courseDetailMenuOpen=false; openEditCourse('${courseId}')`, icon: 'edit', label: 'Edit course' },
            { onclick: `courseDetailMenuOpen=false; openCourseEnrolledPeople('${courseId}')`, icon: 'personPlus', label: 'People' },
            { onclick: `courseDetailMenuOpen=false; openCourseAnalytics('${courseId}')`, icon: 'chart', label: 'Course analytics' },
            { onclick: `toggleCourseDetailMenu(); openCourseCertMarkSheet('${courseId}')`, icon: 'medal', label: 'Certificate pass mark' },
            { onclick: `courseDetailMenuOpen=false; toggleCourseArchive('${courseId}')`, icon: 'folder', label: (allCourses.find(x => x.id === courseId) || {}).archived ? 'Restore course' : 'Archive course' },
            { onclick: `courseDetailMenuOpen=false; deleteCourse('${courseId}')`, icon: 'trash', label: 'Delete course', red: true }
          ]);
        }

        // Owner: the overall grade a student needs (the average of all graded quizzes) to earn the certificate
        let courseCertMarkDraft = 50;
        function openCourseCertMarkSheet(cid){
          const c = allCourses.find(x => x.id === cid); if (!c || !canManageCourse(c)) return;
          closeCourseAddSheet(); courseCertMarkDraft = courseCertMarkOf(c);
          const dim = document.createElement('div'); dim.className = 'cc-sheet-dim'; dim.id = 'cc-sheet-dim'; dim.onclick = closeCourseAddSheet;
          const sh = document.createElement('div'); sh.className = 'cc-sheet cx-opt-sheet cx-cert-sheet'; sh.id = 'cc-sheet'; sh.setAttribute('role', 'dialog');
          sh.innerHTML = `<div class="grab"></div><h3>Certificate pass mark</h3>
            <p class="cxc-p">Students must pass every graded quiz, and the average of all their graded quiz scores must reach this mark to earn the certificate.</p>
            <div class="cqi-bank" style="border:0;margin:0;padding:0;"><div class="stp"><button type="button" onpointerdown="courseHoldStep(event,'stepCourseCertMark',-5)" oncontextmenu="return false">−</button><b id="cx-cert-val">${courseCertMarkDraft}%</b><button type="button" onpointerdown="courseHoldStep(event,'stepCourseCertMark',5)" oncontextmenu="return false">+</button><small>overall average</small></div></div>
            <button type="button" class="cx-btn p" style="width:100%;margin-top:18px;" onclick="saveCourseCertMark('${cid}')">Save</button>`;
          document.body.appendChild(dim); document.body.appendChild(sh);
          requestAnimationFrame(() => { dim.classList.add('on'); sh.classList.add('on'); });
        }
        function stepCourseCertMark(delta){ courseCertMarkDraft = Math.min(100, Math.max(10, courseCertMarkDraft + delta)); const el = document.getElementById('cx-cert-val'); if (el) el.textContent = courseCertMarkDraft + '%'; }
        function saveCourseCertMark(cid){
          const c = allCourses.find(x => x.id === cid); if (!c) return;
          c.certPassMark = courseCertMarkDraft; postCourseInsertRemote(c); closeCourseAddSheet();
          openAppAlertModal(`Saved. Students now need an overall grade of ${courseCertMarkDraft}% to earn the certificate.`);
        }

        function courseSwitchModule(i){
          courseActiveModule = i;
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseDetailHTML();
        }

        // Updates sit at the top beside the three dots. The dot shows while there is one you have not opened yet
        function courseUpdatesNew(c){
          const last = (c.announcements || []).reduce((t, a) => Math.max(t, Number(a.timestamp) || 0), 0);
          try { return last > (Number(localStorage.getItem('course-upd-' + c.id)) || 0); } catch (e) { return false; }
        }
        function openCourseUpdates(id){
          const c = allCourses.find(x => x.id === id);
          try { if (c) localStorage.setItem('course-upd-' + id, String((c.announcements || []).reduce((t, a) => Math.max(t, Number(a.timestamp) || 0), 0))); } catch (e) {}
          setCourseDetailTab(courseDetailTab === 'engage' ? 'lessons' : 'engage');
        }
        function courseUpdatesBtnHTML(c, on){
          const fresh = !on && courseUpdatesNew(c);
          return `<button type="button" class="hdr-circ cx-upd${on ? ' on' : ''}" onclick="openCourseUpdates('${escapeForJsAttr(c.id)}')" title="Updates" aria-label="${fresh ? 'Updates, something new' : 'Updates'}">${gradIcon('<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4a1.500 1.500 0 0 0 1.500 1.500H8l8.500 4V4.500L8 8.500H5.500A1.500 1.500 0 0 0 4 10z"/><path d="M8 15.500l1.200 4.500h2.300l-1-3.300M19.500 10a3 3 0 0 1 0 4"/></svg>')}${fresh ? '<i></i>' : ''}</button>`;
        }
        function setCourseDetailTab(tab){
          courseDetailTab = tab;
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseDetailHTML();
        }

        // ---- Course enrollment form ----
        // Lesson page Next: people who haven't enrolled must enrol before moving on
        function courseLessonNext(courseId, nextId){
          const c = (typeof allCourses !== 'undefined' ? allCourses : []).find(x => x.id === courseId);
          const enrolled = enrolledCourseIds.includes(courseId) || (c && typeof canManageCourse === 'function' && canManageCourse(c));
          if (!enrolled) { openCourseEnrollForm(courseId); return; }
          openCourseItemDetail(courseId, nextId);
        }

        function openCourseEnrollForm(courseId){
          courseEnrollDraft = {
            courseId,
            name: (typeof profileData !== 'undefined' && profileData.name) || '',
            email: (typeof currentUserEmail !== 'undefined' && currentUserEmail) || '',
            agreed: false,
          };
          openOverlay('courseEnroll');
        }

        function updateCourseEnrollField(field, value){
          if (!courseEnrollDraft) return;
          courseEnrollDraft[field] = value;
        }

        function toggleCourseEnrollAgree(){
          if (!courseEnrollDraft) return;
          courseEnrollDraft.agreed = !courseEnrollDraft.agreed;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseEnrollHTML();
        }

        function courseEnrollHTML(){
          const d = courseEnrollDraft;
          if (!d) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const c = allCourses.find(x => x.id === d.courseId);
          if (!c) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const canSubmit = d.name.trim() && d.agreed;
          const total = courseTotalItems(c);
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5" style="padding-bottom:110px;">
                <div class="-mx-5 cx-hdr-w">${overlayHeader('Enroll', '20px', `openOverlay('courseDetail')`, null, { center: true, deskCrumb: courseDeskCrumb(c.id, 'Enroll') })}</div>
                <div class="op-pg">
                <div class="cxq-card op-card" style="margin-top:6px;"><div class="top"><span class="tx"><b>${escapeHtml(c.title)}</b><small>${escapeHtml(stitchOrgName(c.org))}, ${(c.modules || []).length} ${(c.modules || []).length === 1 ? 'module' : 'modules'}</small></span></div>
                  <div class="row"><div class="cell"><b>${escapeHtml(coursePriceLabel(c))}</b><span>Price</span></div><div class="cell"><b>${(c.modules || []).length}</b><span>Modules</span></div><div class="cell"><b>${total}</b><span>Parts</span></div></div></div>
                <div class="op-sec">Your details</div>
                <div class="op-sub" style="margin-bottom:4px;">Add your details and accept the course terms to unlock all modules.</div>
                <label class="op-flab" for="cx-enroll-name">Full name</label>
                <input id="cx-enroll-name" type="text" value="${escapeHtml(d.name)}" oninput="updateCourseEnrollField('name', this.value)" placeholder="Your full name" class="op-in bg-transparent">
                <label class="op-flab" for="cx-enroll-email">Email (optional)</label>
                <input id="cx-enroll-email" type="email" value="${escapeHtml(d.email)}" oninput="updateCourseEnrollField('email', this.value)" placeholder="you@example.com" class="op-in bg-transparent">
                <div class="op-row" style="margin-top:14px;border-bottom:0;align-items:flex-start;">
                  <span class="tx"><b>I agree to the course terms</b><small style="line-height:1.5;">Complete coursework honestly, follow ${escapeHtml(stitchOrgName(c.org))}'s community guidelines, and understand my progress may be visible to the course team.</small></span>
                  <button type="button" class="op-tg${d.agreed ? ' on' : ''}" aria-pressed="${!!d.agreed}" onclick="this.classList.toggle('on');setTimeout(toggleCourseEnrollAgree,320)"><i></i></button>
                </div>
                </div>
              </div>
              <div class="cx-fl">
                <button onclick="openOverlay('courseDetail')" class="cx-btn w" style="width:110px;">Back</button>
                <button onclick="submitCourseEnroll()" ${canSubmit ? '' : 'disabled'} data-why="Add your name and agree to the terms to continue." class="cx-btn p" style="${canSubmit ? '' : 'opacity:.4;'}">Enroll</button>
              </div>
            </div>`;
        }

        async function submitCourseEnroll(){
          const d = courseEnrollDraft;
          if (!d || !d.name.trim() || !d.agreed) return;
          const courseId = d.courseId;
          const wasEnrolled = enrolledCourseIds.includes(courseId);
          courseEnrollments[courseId] = { name: d.name.trim(), email: d.email.trim(), agreedAt: Date.now() };
          if (!wasEnrolled) enrolledCourseIds.push(courseId);
          courseEnrollDraft = null;
          currentCourseId = courseId;
          openOverlay('courseDetail');
          queueSaveUserState();
          if (!wasEnrolled) {
            const c = allCourses.find(x => x.id === courseId);
            if (c) {
              c.enrolledCount = (c.enrolledCount || 0) + 1;
              // Record who enrolled
              const myId = await getCurrentUserId();
              if (myId) {
                if (!c.enrolledUsers) c.enrolledUsers = [];
                if (!c.enrolledUsers.some(u => u.id === myId)) {
                  c.enrolledUsers.push({
                    id: myId,
                    name: d.name.trim(),
                    username: (typeof profileData !== 'undefined' && profileData.username) || '',
                    enrolledAt: Date.now(),
                    progress: 0, done: 0, doneIds: [],
                  });
                }
                if (c.leftUsers) c.leftUsers = c.leftUsers.filter(u => u.id !== myId);
              }
              // Students can't write to the courses table directly
              courseReportSelf(courseId, 'enroll', { name: d.name.trim(), username: (typeof profileData !== 'undefined' && profileData.username) || '' });
            }
          }
        }

        function leaveCourse(courseId){
          const c = allCourses.find(x => x.id === courseId);
          openAppConfirmModal(
            c ? `End enrollment in "${c.title}"?` : 'End this enrollment?',
            "This removes your access to locked modules and your saved quiz answers for this course. You can re-enroll any time.",
            'End Enrollment',
            function(){
              enrolledCourseIds = enrolledCourseIds.filter(id => id !== courseId);
              delete courseEnrollments[courseId];
              if (c) {
                (c.modules || []).forEach(m => (m.items || []).forEach(it => {
                  delete courseQuizAnswers[it.id];
                  delete courseQuizSubmitted[it.id];
                }));
                (c.finalItems || []).forEach(it => {
                  delete courseQuizAnswers[it.id];
                  delete courseQuizSubmitted[it.id];
                });
              }
              const ov = document.getElementById('overlay');
              if (ov && currentOverlayKind === 'courseDetail') ov.innerHTML = courseDetailHTML();
              queueSaveUserState();
              if (c) {
                c.enrolledCount = Math.max(0, (c.enrolledCount || 0) - 1);
                getCurrentUserId().then(myId => {
                  if (myId && c.enrolledUsers) {
                    const me = c.enrolledUsers.find(u => u.id === myId);
                    if (me) {
                      if (!c.leftUsers) c.leftUsers = [];
                      c.leftUsers = c.leftUsers.filter(u => u.id !== myId);
                      c.leftUsers.push({ id: myId, name: me.name || '', username: me.username || '', enrolledAt: me.enrolledAt || null, leftAt: Date.now(), progress: me.progress || 0 });
                    }
                    c.enrolledUsers = c.enrolledUsers.filter(u => u.id !== myId);
                  }
                  courseReportSelf(courseId, 'leave', {});
                });
              }
            }
          );
        }

        // ---- Course detail screen (modules, resources, engage tabs) ----
        // Only a real uploaded photo counts as a cover. The old generated colour/illustration covers (SVG) are ignored,
        // so those courses show the plain white card with the faded wave.
        function courseIsRealCover(u){ return !!u && !/^data:image\/svg\+xml/i.test(String(u)); }
        function courseCoverOf(c){
          if (courseIsRealCover(c.photo)) return c.photo;
          try {
            const j = (typeof jobsData !== 'undefined' && jobsData.courses || []).find(x => x.courseId === c.id || x.id === c.opportunityId);
            return (j && courseIsRealCover(j.coverImage)) ? j.coverImage : '';
          } catch (e) { return ''; }
        }

        // Desktop breadcrumb header shared by every course page: Courses | Course name | this page
        function courseDeskCrumb(courseId, last){
          const c = allCourses.find(x => x.id === courseId);
          const out = [['Courses', 'closeOverlay()']];
          if (c && last) out.push([escapeHtml(c.title), `openCourseDetail('${courseId}')`]);
          out.push([escapeHtml(last || (c && c.title) || 'Course')]);
          return out;
        }

        function courseDetailHTML(){
          const c = allCourses.find(x => x.id === currentCourseId);
          if (!c) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const enrolled = enrolledCourseIds.includes(c.id);
          const mod = c.modules[courseActiveModule];
          const locked = courseActiveModule > 0 && !enrolled;
          const total = courseTotalItems(c);
          const done = courseCompletedItems(c);
          const pct = total ? Math.round((done / total) * 100) : 0;
          const isLive = c.deliveryType === 'live';
          const resources = c.resources || [];
          const announcements = c.announcements || [];
          if (canManageCourse(c)) return coursePreviewAsStudent ? courseDiscoverHTML(c, total) : courseManageHTML(c, total);
          if (!enrolled && !canManageCourse(c)) return courseDiscoverHTML(c, total);
          if (enrolled && !canManageCourse(c)) return courseLearnHTML(c, total, done, pct);
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5 pb-8">
                <div class="-mx-5 ov-sticky-wrap">
                  ${canManageCourse(c)
                    ? menuOverlayHeader('Dashboard', courseDetailMenuOpen, 'toggleCourseDetailMenu', courseDetailMenuDropdownHTML(c.id), {backFn: 'overlayGoBack', shortDashes: true, dotsMenuIcon: true, deskCrumb: courseDeskCrumb(c.id, 'Dashboard')})
                    : overlayHeader(escapeHtml(c.title), '20px', null, null, { deskCrumb: courseDeskCrumb(c.id) })}
                </div>
                <div class="relative overflow-hidden rounded-3xl mb-4" style="height:190px;margin-top:10px;background:${courseFallbackGrad(c)};">
                  ${courseCoverFill(c)}
                  <div class="absolute inset-0" style="background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.6) 100%);"></div>
                  <div class="absolute flex items-center" style="top:12px;left:12px;gap:6px;">${isLive ? '<span class="text-[10px] font-bold uppercase" style="color:#fff;letter-spacing:.04em;text-shadow:0 1px 5px rgba(0,0,0,.55);">Live Teaching</span>' : ''}</div>
                  <div class="absolute" style="left:16px;right:16px;bottom:14px;">
                    <button onclick="openCourseEnrolledPeople('${c.id}')" class="text-[11px] font-bold uppercase tracking-wide flex items-center gap-1" style="color:rgba(255,255,255,.85);">${escapeHtml(stitchOrgName(c.org))}</button>
                    <div class="font-display text-white" style="font-size:24px;line-height:1.12;text-shadow:0 1px 6px rgba(0,0,0,.35);">${escapeHtml(c.title)}</div>
                  </div>
                </div>
                <div class="flex gap-2 mb-4">
                  ${[[String((c.modules || []).length), 'Modules'], [String(total), 'Parts'], [coursePriceLabel(c), 'Price'], [String(c.enrolledCount || 0), 'Enrolled']].map(([v, l]) => `<div class="flex-1 rounded-2xl bg-gray-50 border border-gray-100 py-2.5 text-center"><div class="font-bold text-sm" style="color:${NAVY};">${escapeHtml(v)}</div><div class="text-[10.5px] text-gray-400">${l}</div></div>`).join('')}
                </div>
                ${!canManageCourse(c) ? `<button onclick="openReportClass('course','${escapeForJsAttr(c.id)}','${escapeForJsAttr(c.title)}')" class="text-[11px] font-semibold text-gray-400 mb-3 inline-flex items-center gap-1">${Icon('flag','w-3 h-3')} Report this course</button>` : ''}
                ${courseWelcomeVideoBlockHTML(c, true)}
                <div class="text-sm text-gray-600 leading-relaxed mb-4">${renderRichText(c.description)}</div>

                ${courseLiveSectionHTML(c)}
                <div class="flex gap-2 mb-4 bg-gray-100 rounded-full p-1">
                  <button onclick="setCourseDetailTab('content')" class="flex-1 rounded-full py-2 text-xs font-bold ${courseDetailTab === 'content' ? 'text-white' : 'text-gray-500'}" style="${courseDetailTab === 'content' ? `background:${NAVY};` : ''}">Content</button>
                  <button onclick="setCourseDetailTab('engage')" class="flex-1 rounded-full py-2 text-xs font-bold ${courseDetailTab === 'engage' ? 'text-white' : 'text-gray-500'}" style="${courseDetailTab === 'engage' ? `background:${NAVY};` : ''}">Engage${announcements.length ? ` (${announcements.length})` : ''}</button>
                  <button onclick="setCourseDetailTab('resources')" class="flex-1 rounded-full py-2 text-xs font-bold ${courseDetailTab === 'resources' ? 'text-white' : 'text-gray-500'}" style="${courseDetailTab === 'resources' ? `background:${NAVY};` : ''}">Resources${resources.length ? ` (${resources.length})` : ''}</button>
                </div>

                ${courseDetailTab === 'resources' ? courseResourcesTabHTML(c, enrolled) : courseDetailTab === 'engage' ? courseEngageTabHTML(c) : (!c.modules.length ? `
                  <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">
                    <div class="flex justify-center mb-2 text-gray-400">${Icon('bookOutline','w-6 h-6')}</div>
                    No modules have been added to this course yet.
                    ${canManageCourse(c) ? `<button onclick="openEditCourse('${c.id}')" class="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-semibold text-xs text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">${Icon('plus','w-3.5 h-3.5')} Add the first module</button>` : ''}
                  </div>` : `
                  <div class="pill-bleed flex items-center gap-2 overflow-x-auto no-scrollbar mb-4 pb-1">
                    ${c.modules.map((m, i) => {
                      const modDone = enrolled && courseModuleCompleted(c, i);
                      return `
                      <button onclick="courseSwitchModule(${i})" class="flex-shrink-0 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${i === courseActiveModule ? 'text-white' : 'text-gray-500 bg-gray-100'}" style="${i === courseActiveModule ? `background:${NAVY};` : ''}">
                        ${(i > 0 && !enrolled) ? Icon('lock','w-3 h-3') : ''} ${i + 1}
                        ${modDone ? `<span class="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">${IconBold('check','w-2.5 h-2.5')}</span>` : ''}
                      </button>`;
                    }).join('')}
                  </div>
                  ${!enrolled ? `
                    <button onclick="openCourseEnrollForm('${c.id}')" class="w-full flex items-center justify-center gap-2 rounded-full font-bold text-sm text-white mb-5" style="padding:14px 0;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">
                      ${Icon('plus','w-4 h-4')} Enroll${courseIsPaid(c) ? ' for ' + coursePriceLabel(c) : ' for free'}
                    </button>` : `
                    <div class="mb-5">
                      <div class="flat-post flex items-center gap-4 bg-white border border-gray-100 shadow-sm rounded-3xl p-4" style="padding:16px;">
                        <div class="relative flex-shrink-0" style="width:64px;height:64px;">
                          <svg width="64" height="64" viewBox="0 0 64 64" style="transform:rotate(-90deg);"><circle cx="32" cy="32" r="27" fill="none" stroke="#eef0f4" stroke-width="7"/><circle cx="32" cy="32" r="27" fill="none" stroke="${pct === 100 ? '#059669' : NAVY}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(169.6 * pct / 100).toFixed(1)} 169.6"/></svg>
                          <div class="absolute inset-0 flex items-center justify-center font-bold text-sm text-gray-800">${pct}%</div>
                        </div>
                        <div class="min-w-0 flex-1">
                          ${pct === 100 ? `<div class="text-sm font-bold text-gray-800">Course completed</div><div class="text-xs text-gray-400">Congrats on finishing the course!</div>`
                          : `<div class="text-sm font-bold text-gray-800">${done} of ${total} lessons done</div>${courseNextItem(c) ? `<div class="text-xs text-gray-400 truncate">Up next: ${escapeHtml(courseNextItem(c).title || 'Next lesson')}</div>` : ''}`}
                        </div>
                      </div>
                      ${pct === 100 ? `
                      <button onclick="openCourseCertificate('${c.id}')" class="w-full mt-3 flex items-center justify-center gap-2 rounded-full font-bold text-sm text-white" style="padding:13px 0;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">${Icon('trophy','w-4 h-4')} Get your certificate</button>
                      ` : ''}
                      <button onclick="leaveCourse('${c.id}')" class="w-full mt-3 flex items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm" style="background:transparent;color:#DC2626;">
                        ${Icon('logout','w-4 h-4')} End Enrollment
                      </button>
                    </div>`}
                  <div class="text-sm font-bold text-gray-700 mb-1">${escapeHtml(mod.title)}</div>
                  ${mod.description ? `<div class="text-xs text-gray-500 leading-relaxed mb-3">${renderRichText(mod.description)}</div>` : `<div class="mb-3"></div>`}
                  ${locked ? `
                    <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">
                      <div class="flex justify-center mb-2 text-gray-400">${Icon('lock','w-6 h-6')}</div>
                      Enroll to unlock this module. Module 1 is free to preview.
                    </div>` : mod.items.map(it => courseItemCardHTML(c, it)).join('')}
                  ${(c.finalItems && c.finalItems.length) ? `
                    <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-3 mt-6">Final Project</div>
                    ${!enrolled ? `
                      <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">
                        <div class="flex justify-center mb-2 text-gray-400">${Icon('lock','w-6 h-6')}</div>
                        Enroll to unlock the final project.
                      </div>` : c.finalItems.map(it => courseItemCardHTML(c, it)).join('')}
                  ` : ''}
                `)}
                <div style="height:20px;"></div>
              </div>
            </div>`;
        }

        // ---- Creator side: home strip, course dashboard, content builder, preview ----
        let coursePreviewAsStudent = false;
        function startCoursePreview(){ coursePreviewAsStudent = true; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseDetailHTML(); }
        function exitCoursePreview(){ coursePreviewAsStudent = false; courseDetailTab = 'content'; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseDetailHTML(); }
        function courseMoneyShort(n){ n = Number(n) || 0; return '₵' + (n >= 10000 ? (Math.round(n / 100) / 10) + 'k' : Math.round(n).toLocaleString('en-US')); }
        function courseEarnedFor(c){
          if (typeof walletState === 'undefined' || !walletState.loaded) return null;
          return (walletState.payments || []).filter(x => x.status === 'paid' && x.product_id === c.id).reduce((n, x) => n + Number(x.creator_net || 0), 0);
        }
        function courseEarnedTotal(list){
          if (typeof walletState === 'undefined' || !walletState.loaded) return null;
          return list.reduce((n, c) => n + (courseEarnedFor(c) || 0), 0);
        }
        function courseKickCreatorWallet(){
          try {
            if (typeof walletState === 'undefined' || walletState.loaded || walletState.loading || window.__courseWalletKick || typeof loadCreatorWallet !== 'function') return;
            window.__courseWalletKick = true;
            Promise.resolve(loadCreatorWallet()).then(() => {
              document.querySelectorAll('.js-course-earned').forEach(el => {
                const id = el.getAttribute('data-course');
                const mine = allCourses.filter(c => c.createdBy && typeof currentUserId !== 'undefined' && c.createdBy === currentUserId);
                const v = id === 'all' ? courseEarnedTotal(mine) : courseEarnedFor(allCourses.find(c => c.id === id) || {});
                el.textContent = v === null ? '—' : courseMoneyShort(v);
              });
            }).catch(() => {});
          } catch (e) {}
        }
        function courseTileHTML(label, value, extra){
          const tint = ({ Earned: 'green', Students: 'blue', Enrolled: 'blue', Completed: 'purple' })[label] || 'blue';
          return `<div class="cx-stat cx-t-${tint}"><small>${label}</small><b>${value}</b></div>`;
        }

        function openCourseAddItemToModule(courseId, mi, type){
          openCourseAddItemPage(courseId, type);
          courseItemPageModuleIndex = mi;
          if (typeof rerenderCourseItemPage === 'function') rerenderCourseItemPage();
        }

        function courseManageHTML(c, total){
          const A = courseAnalyticsCollect(c);
          const users = c.enrolledUsers || [];
          const tab = ['resources', 'engage'].includes(courseDetailTab) ? courseDetailTab : 'content';
          const earned = courseEarnedFor(c);
          courseKickCreatorWallet();
          const announcements = c.announcements || [];
          const resources = c.resources || [];
          const tint = cxTint(c);
          const tabBtn = (k, label) => `<button onclick="setCourseDetailTab('${k}')" class="filter-pill flex-shrink-0${tab === k ? ' on' : ''}">${label}</button>`;
          const act = (label, fn, icon, t) => `<button onclick="${fn}" class="cx-act cx-t-${t}"><span class="cx-chip">${cxIcon(icon, 21)}</span><span>${label}</span></button>`;
          const worst = A.modules.length ? A.modules.reduce((m, x, i) => (x.pct < A.modules[m].pct ? i : m), 0) : -1;
          let body;
          if (tab === 'resources') body = courseResourcesTabHTML(c, true);
          else if (tab === 'engage') body = courseEngageTabHTML(c);
          else {
            const wv = c.welcomeVideo && c.welcomeVideo.url;
            const welcome = wv ? `
              <div class="cx-lrow cx-t-blue" style="margin-bottom:12px;">
                <div class="relative overflow-hidden flex-shrink-0 bg-black" style="width:64px;height:44px;border-radius:12px;"><video src="${escapeHtml(c.welcomeVideo.url)}#t=0.1" class="w-full h-full object-cover" muted playsinline preload="metadata" style="pointer-events:none;"></video></div>
                <span class="grow"><b>Welcome video</b><small>Shown to everyone</small></span>
                <button onclick="openEditCourse('${c.id}')" style="font-size:13px;font-weight:700;color:#1E90FF;flex-shrink:0;">Replace</button>
              </div>` : courseCoverOf(c) ? `
              <div class="cx-lrow cx-t-blue" style="margin-bottom:12px;">
                <div class="relative overflow-hidden flex-shrink-0" style="width:64px;height:44px;border-radius:12px;"><img src="${escapeHtml(courseCoverOf(c))}" alt="" class="w-full h-full object-cover"></div>
                <span class="grow"><b>Cover picture</b><small>Shown to everyone</small></span>
                <button onclick="openEditCourse('${c.id}')" style="font-size:13px;font-weight:700;color:#1E90FF;flex-shrink:0;">Change</button>
              </div>` : `
              <button onclick="openEditCourse('${c.id}')" class="cx-note cx-t-amber" style="width:100%;margin-bottom:12px;align-items:center;justify-content:center;font-weight:700;">${cxIcon('image', 18)} Add a cover picture or welcome video</button>`;
            const mods = (c.modules || []).map((m, mi) => {
              const st = A.modules[mi] || { pct: 0 };
              const n = (m.items || []).length;
              const stuck = mi === worst && A.modules.length > 1 && st.pct < 100;
              return `
                <div class="cx-mod ${stuck && users.length ? 'cx-t-amber' : ''}" ${stuck && users.length ? 'style="background:var(--cx-card);border:1px solid var(--cx-line);"' : ''}>
                  <div class="hd"><span style="flex:1;min-width:0;"><b>Module ${mi + 1}: ${escapeHtml(m.title || 'Untitled')}</b><small>${n} part${n === 1 ? '' : 's'}${users.length ? `, ${st.pct}% finish this` : ''}</small></span>${users.length ? `<span style="font-size:12.5px;font-weight:700;color:${stuck ? 'var(--tf)' : '#1E90FF'};">${st.pct}%</span>` : ''}</div>
                  ${users.length ? `<div class="cx-bar cx-t-${stuck ? 'amber' : 'blue'}" style="margin-bottom:${stuck ? '8px' : '12px'};"><i style="width:${st.pct}%"></i></div>` : ''}
                  ${stuck && users.length ? `<div style="font-size:12.5px;color:var(--tf);margin-bottom:10px;">Most people stop here. A shorter lesson might help.</div>` : ''}
                  <div class="rows">${(m.items || []).map((it, ii) => cxLessonRow(c, it, { edit: true, onclick: `openEngageItem('${c.id}', ${mi}, ${ii})` })).join('')}</div>
                  <button onclick="openCourseAddItemToModule('${c.id}', ${mi}, 'video')" class="cx-lrow" style="justify-content:center;margin-top:8px;background:transparent;border:1.5px dashed var(--cx-line);font-size:13px;font-weight:700;color:var(--cx-mut);">+ Add to this module</button>
                </div>`;
            }).join('');
            const finals = (c.finalItems || []);
            body = `
              ${welcome}
              ${mods || `<div class="cx-empty" style="margin-bottom:12px;">No modules yet. Add the first one below.</div>`}
              ${finals.length ? `<div class="cx-mod"><div class="hd"><span style="flex:1;"><b>Final project</b></span></div><div class="rows">${finals.map(it => cxLessonRow(c, it, { plain: true })).join('')}</div></div>` : ''}
              <div class="cx-sec"><h3>Add</h3></div>
              <div class="cx-addpills">
                <button type="button" onclick="openEngageAddModule('${c.id}')" class="cx-addpill"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="6" rx="2"/><rect x="4" y="14" width="16" height="6" rx="2"/></svg><span>Module</span></button>
                <button type="button" onclick="openEngageAddItem('${c.id}','video')" class="cx-addpill"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/></svg><span>Video</span></button>
                <button type="button" onclick="openEngageAddItem('${c.id}','reading')" class="cx-addpill"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg><span>Reading</span></button>
                <button type="button" onclick="openEngageAddItem('${c.id}','gradedQuiz')" class="cx-addpill"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9"/></svg><span>Quiz</span></button>
                <button type="button" onclick="openEngageAddItem('${c.id}','assignment')" class="cx-addpill"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg><span>Assignment</span></button>
                <button type="button" onclick="openEngageAddItem('${c.id}','project')" class="cx-addpill"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><span>Project</span></button>
              </div>`;
          }
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5 cx-page" style="padding-bottom:110px;">
                <div class="-mx-5 ov-sticky-wrap cx-hdr-w">${menuOverlayHeader(escapeHtml(c.title), courseDetailMenuOpen, 'toggleCourseDetailMenu', courseDetailMenuDropdownHTML(c.id), {backFn: 'overlayGoBack', shortDashes: true, dotsMenuIcon: true, titleLeft: true, deskCrumb: courseDeskCrumb(c.id)})}</div>
                <div class="cx-stats" style="margin-top:6px;">
                  ${courseTileHTML('Earned', `<span class="js-course-earned" data-course="${c.id}">${earned === null ? '—' : courseMoneyShort(earned)}</span>`)}
                  ${courseTileHTML('Students', String(users.length || c.enrolledCount || 0))}
                  ${courseTileHTML('Completed', A.completionRate + '%')}
                </div>
                ${courseLiveSectionHTML(c)}
                <div class="cx-acts2">
                  <button onclick="openCourseAnnounceSheet('${c.id}')">${cxIcon('megaphone', 20)}<span>Announce</span></button>
                  <button onclick="shareCourseLink('${c.id}')">${cxIcon('share', 20)}<span>Share</span></button>
                </div>
                <div class="op-pills cx-tabs">${tabBtn('content', 'Content')}${tabBtn('resources', 'Resources' + (resources.length ? ' (' + resources.length + ')' : ''))}${tabBtn('engage', 'Updates' + (announcements.length ? ' (' + announcements.length + ')' : ''))}</div>
                ${body}
              </div>
              <div class="cx-fl"><button onclick="startCoursePreview()" class="cx-btn p">${cxIcon('eye', 18)} Preview as a student</button></div>
            </div>`;
        }

        // ---- Course path: lessons down a winding trail of paw prints ----
        // Days in a row (ending today or yesterday) on which at least one lesson was finished
        function coursePawStreak(items){
          const key = t => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
          const days = new Set(items.map(courseItemDoneAt).filter(Boolean).map(key));
          if (!days.size) return 0;
          const d = new Date(); if (!days.has(key(d.getTime()))) d.setDate(d.getDate() - 1);
          let n = 0; while (days.has(key(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
          return n;
        }
        function coursePawPrint(x, y, deg, cls, delay){
          return `<g class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})"${delay != null ? ` style="animation-delay:${delay}s"` : ''}><path d="M0 .5c3.6 0 6.2 2.6 6.2 5.2 0 2.2-1.8 3.3-3.4 3.3-1.2 0-1.8-.6-2.8-.6s-1.6.6-2.8.6C-4.4 9-6.2 7.9-6.2 5.7-6.2 3.1-3.6.5 0 .5z"/><ellipse cx="-6.3" cy="-2.6" rx="1.9" ry="2.4" transform="rotate(-20 -6.3 -2.6)"/><ellipse cx="-2.4" cy="-6.4" rx="2" ry="2.6"/><ellipse cx="2.4" cy="-6.4" rx="2" ry="2.6"/><ellipse cx="6.3" cy="-2.6" rx="1.9" ry="2.4" transform="rotate(20 6.3 -2.6)"/></g>`;
        }
        // Paw prints along a curve from one lesson down to the next, toes pointing the way you walk
        function coursePawTrail(a, b, cls, fresh){
          const dy = b.y - a.y, c1 = { x: a.x, y: a.y + dy * .55 }, c2 = { x: b.x, y: b.y - dy * .55 };
          const at = t => { const u = 1 - t; return { x: u*u*u*a.x + 3*u*u*t*c1.x + 3*u*t*t*c2.x + t*t*t*b.x, y: u*u*u*a.y + 3*u*u*t*c1.y + 3*u*t*t*c2.y + t*t*t*b.y }; };
          const pts = []; let len = 0, prev = at(0);
          for (let k = 0; k <= 120; k++) { const p = at(k / 120); len += Math.hypot(p.x - prev.x, p.y - prev.y); pts.push({ p, len }); prev = p; }
          let out = '', n = 0;
          for (let d = 50; d < len - 44; d += 27, n++) {
            let k = pts.findIndex(q => q.len >= d); if (k < 1) k = 1;
            const p = pts[k].p, q = pts[k - 1].p, ang = Math.atan2(p.y - q.y, p.x - q.x), side = (n % 2 ? 1 : -1) * 7;
            out += coursePawPrint(p.x + Math.cos(ang + Math.PI / 2) * side, p.y + Math.sin(ang + Math.PI / 2) * side, ang * 180 / Math.PI + 90, cls + (fresh ? ' new' : ''), fresh ? .15 + n * .14 : null);
          }
          return out;
        }
        function coursePawPathHTML(c, next){
          restoreCoursePathPos(c.id);
          const W = 330, ROW = 156, NODE = 84, BAN = 92;
          // Positions are worked out on a 330 wide grid, then placed as percentages so the path fits narrower phones without the module cards being cut off
          const pc = v => (v / W * 100).toFixed(3) + '%';
          const xs = [.5, .78, .5, .22];
          const groups = (c.modules || []).map((m, mi) => ({ label: 'MODULE ' + (mi + 1) + ' OF ' + (c.modules || []).length, title: m.title || 'Module ' + (mi + 1), items: m.items || [] }))
            .concat([{ label: 'FINAL PROJECT', title: 'Final project', items: c.finalItems || [] }]).filter(g => g.items.length);
          const all = groups.flatMap(g => g.items), total = all.length;
          const doneN = all.filter(isCourseItemComplete).length;
          // A lesson was just finished: the trail into the next lesson walks in, and the lesson bounces
          let fresh = false;
          try { const k = 'cxp-seen-' + c.id, seen = localStorage.getItem(k); if (seen !== null && Number(seen) < doneN && next) fresh = true; if (!(fresh || (window.MR && Number(seen) < doneN)) || seen === null) localStorage.setItem(k, String(doneN)); } catch (e) {}   // the walk itself marks it as seen, once it has really been watched (mobile-refresh.js)
          const sv = (w, sw) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round">`;
          const IC = {
            check: sv(34, 2.6) + '<path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
            play: '<svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
            lock: '<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
            quiz: sv(34, 2.1) + '<rect x="5" y="4.5" width="14" height="16.5" rx="3"/><path d="M9.5 3h5v3h-5z"/><path d="M8.6 13.4l2.4 2.4 4.4-4.8"/></svg>',   // clipboard with a tick: a graded quiz
            award: sv(38) + '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/></svg>'
          };
          let y = 4, k = 0, html = '';
          const nodes = [];
          groups.forEach(g => {
            const gd = g.items.filter(isCourseItemComplete).length, gp = Math.round(gd / g.items.length * 100), r = 22, cc = 2 * Math.PI * r;
            html += `<div class="cxp-ban" style="top:${y}px"><div class="cxp-bt"><small>${escapeHtml(g.label)}</small><b>${escapeHtml(g.title)}</b></div>
              <svg width="58" height="58" viewBox="0 0 58 58" class="cxp-ring"><circle cx="29" cy="29" r="${r}" fill="none" class="tr" stroke-width="6"/><circle cx="29" cy="29" r="${r}" fill="none" stroke="#1e90ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="${cc * gp / 100} ${cc}" transform="rotate(-90 29 29)"/><text x="29" y="33.5" text-anchor="middle">${gp}%</text></svg></div>`;
            y += BAN + 40;
            g.items.forEach(it => { nodes.push({ it, x: xs[k % 4] * W, y: y + NODE / 2 }); y += ROW; k++; });
            y += 8;
          });
          const certReady = total > 0 && doneN === total;
          const cert = { x: W / 2, y: y + NODE / 2, cert: true };
          nodes.push(cert); y += NODE + 40;
          const curIdx = next ? nodes.findIndex(n => n.it && n.it.id === next.id) : -1;
          let paws = '';
          for (let i = 0; i < nodes.length - 1; i++) {
            const walked = !!(nodes[i].it && isCourseItemComplete(nodes[i].it));
            paws += coursePawTrail(nodes[i], nodes[i + 1], walked ? 'on' : 'off', fresh && i + 1 === curIdx);
          }
          nodes.forEach((n, i) => {
            if (n.cert) {
              html += `<button type="button" class="cxp-node cxp-cert${certReady ? ' ready' : ''}" style="left:calc(${pc(n.x)} - 47px);top:${n.y - 47}px" onclick="openCourseCertificate('${c.id}')" aria-label="Certificate">${IC.award}</button><span class="cxp-lbl" style="left:calc(${pc(n.x)} + 58px);top:${n.y - 15}px">Certificate</span>`;
              return;
            }
            const it = n.it, done = isCourseItemComplete(it), cur = i === curIdx, quiz = courseItemIsQuiz(it.type);
            const st = done ? 'done' : cur ? 'cur' : 'lock';
            const ic = done ? (quiz ? IC.quiz : IC.check) : cur ? IC.play : (quiz ? IC.quiz : IC.lock);
            html += `<button type="button" class="cxp-node ${st}${cur && fresh ? ' bounce' : ''}" style="left:calc(${pc(n.x)} - ${NODE / 2}px);top:${n.y - NODE / 2}px" onclick="openCoursePawSheet('${c.id}','${it.id}')" aria-label="${escapeHtml(it.title || 'Lesson')}">${ic}</button>`;
            if (cur) html += `<span class="cxp-tip" style="left:${pc(n.x)};top:${n.y - NODE / 2 - 40}px">${courseVideoPos[it.id] || doneN ? (courseVideoPos[it.id] ? 'Resume' : 'Next') : 'Start'}</span>`;
            const q = done && quiz ? courseQuizScoreOf(it) : null;
            // Beside each lesson, in the empty side of the path: its name and where you are with it
            const kind = courseItemTypeLabel(it.type), dur = it.duration ? String(it.duration) : '';
            const sub = done ? (q ? 'Done, ' + q.right + ' of ' + q.total + ' right' : 'Done')
              : cur ? ['Up next', dur].filter(Boolean).join(', ')
              : [kind, dur].filter(Boolean).join(', ');
            const left = n.x >= W / 2;
            html += `<div class="cxp-side ${left ? 'l' : 'r'}${done ? ' done' : cur ? ' cur' : ''}" style="${left ? `right:calc(${pc(W - n.x)} + ${NODE / 2 + 14}px);width:calc(${pc(n.x)} - ${NODE / 2 + 18}px)` : `left:calc(${pc(n.x)} + ${NODE / 2 + 14}px);width:calc(${pc(W - n.x)} - ${NODE / 2 + 18}px)`};top:${n.y}px"><b>${escapeHtml(it.title || 'Lesson')}</b><small>${escapeHtml(sub)}</small></div>`;
          });
          if (fresh) setTimeout(() => {
            const old = document.getElementById('cxp-done'); if (old) old.remove();
            const t = document.createElement('div'); t.id = 'cxp-done';
            t.innerHTML = `<span class="ic${window.TUS ? ' tus' : ''}">${window.TUS ? TUS.img('party-s') : ''}${sv(24, 2.6)}<path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span><b>Lesson done</b><small>${total - doneN === 0 ? 'Your certificate is waiting' : total - doneN === 1 ? 'One more to go, then your certificate' : (total - doneN) + ' to go, keep walking'}</small></span>`;
            document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('on'));
            setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, 3200);
          }, 350);
          return `<div class="cxp"><div class="cxp-col" style="width:min(${W}px,100%);height:${y}px"><svg class="cxp-paws" width="100%" height="${y}" viewBox="0 0 ${W} ${y}" preserveAspectRatio="none">${paws}</svg>${html}</div></div>`;
        }
        // Tap a lesson on the path: a sheet with what it is and one button
        // Tapping a lesson on the path opens it straight away. If something before it is not finished yet,
        // openCourseItemDetail says which part to finish first
        // Coming back from it returns to the same place on the path.
        function openCoursePawSheet(cid, itemId){
          const page = document.querySelector('#overlay .cxs-page');
          coursePathPos = page ? { id: cid, top: page.scrollTop } : null;
          openCourseItemDetail(cid, itemId);
        }
        let coursePathPos = null;
        function restoreCoursePathPos(cid){
          const pos = coursePathPos; if (!pos || pos.id !== cid) return;
          setTimeout(() => {
            const page = document.querySelector('#overlay .cxs-page');
            if (!page || currentOverlayKind !== 'courseDetail') return;
            coursePathPos = null; page.scrollTop = pos.top;
          }, 0);
        }

        // ---- Learning space for people who have enrolled ----
        function courseLearnHTML(c, total, done, pct){
          const tab = ['progress', 'resources', 'engage'].includes(courseDetailTab) ? courseDetailTab : 'lessons';
          const announcements = c.announcements || [];
          const next = courseNextItem(c);
          const sessions = (c.liveSessions || []).filter(l => !lectureIsExpired(l)).sort((a, b) => (b.status === 'live') - (a.status === 'live') || (a.date + a.time).localeCompare(b.date + b.time));
          const ls = sessions[0];
          const banner = ls ? courseSessionCardHTML(c, ls, false, true) : '';
          const tabBtn = (k, label) => `<button onclick="setCourseDetailTab('${k}')" class="filter-pill flex-shrink-0${tab === k ? ' on' : ''}">${label}</button>`;
          const S = courseStatsOf(c);
          const items = S.items;
          const sv = (w, sw) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round">`;
          const ICO = {
            check: sv(20, 2.6) + '<path d="M5 12l5 5L20 7"/></svg>',
            play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>',
            lock: sv(18) + '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
            award: sv(24) + '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/></svg>'
          };
          const fmtT = sec => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
          const curMod = next ? (c.modules || []).findIndex(m => (m.items || []).some(it => it.id === next.id)) : -1;
          let body;
          if (tab === 'resources') body = courseResourcesTabHTML(c, true);
          else if (tab === 'engage') body = courseEngageTabHTML(c);
          else if (tab === 'progress') {
            // this week (Mon..Sun), from the dates lessons were finished
            const now = new Date(); const day = (now.getDay() + 6) % 7;
            const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day).getTime();
            const week = [0, 0, 0, 0, 0, 0, 0];
            items.forEach(it => { const t = courseItemDoneAt(it); if (t >= mon && t < mon + 7 * 864e5) week[Math.floor((t - mon) / 864e5)]++; });
            const wk = week.reduce((a, b) => a + b, 0), goal = 3, mx = Math.max(2, ...week);
            const chip = (v, l) => `<div class="cxs-chip"><b>${escapeHtml(v)}</b><span>${l}</span></div>`;
            const quizRows = items.map(it => [it, courseQuizScoreOf(it)]).filter(x => x[1]);
            const left = items.length - S.done.length;
            body = `
              <div class="cxs-card">
                <div class="cxs-row" style="justify-content:space-between;"><span class="cxs-h">This week</span><span class="cxs-mut">Goal: ${goal} lessons</span></div>
                <div class="cxs-week">${week.map((v, i) => `<div><i style="height:${v ? Math.max(14, Math.round(v / mx * 84)) : 6}px;${v ? '' : 'background:var(--cxs-line);'}"></i><span>${'MTWTFSS'[i]}</span></div>`).join('')}</div>
                <div class="cxs-mut" style="margin-top:10px;">${wk} lesson${wk === 1 ? '' : 's'} this week${wk >= goal ? ', goal reached' : ', ' + (goal - wk) + ' to reach your goal'}</div>
              </div>
              <div class="cxs-chips">
                ${chip(S.done.length + '/' + items.length, 'Parts done')}${chip(courseMinutesLabel(S.learned), 'Learned')}${(() => { const g = courseGradeOf(c); return chip(g.avg === null ? '—' : g.avg + '%', 'Course grade'); })()}
                ${chip(S.modsDone + '/' + S.mods.length, 'Modules done')}${chip(courseMinutesLabel(S.left), 'Time left')}${chip(S.startedAt ? courseShortDate(S.startedAt) : '—', 'Started')}
              </div>
              ${quizRows.length ? `<div class="cxs-sec">Quiz results</div><div class="cxs-quiz">${quizRows.map(([it, q]) => `<button onclick="openCourseItemDetail('${c.id}','${it.id}')"><span>${escapeHtml(it.title || 'Quiz')}</span><b class="${q.right === q.total ? 'full' : ''}">${q.right}/${q.total}</b></button>`).join('')}</div>` : ''}
              <button class="cxs-cert" ${pct === 100 ? `onclick="openCourseCertificate('${c.id}')"` : 'disabled'}>
                <span class="ic">${ICO.award}</span>
                <span style="flex:1;min-width:0;text-align:left;"><b>Certificate</b><small>${(() => { const st = courseCertStatus(c); return st.ok ? 'Ready. Tap to view it' : st.left ? 'Finish ' + st.left + ' more part' + (st.left === 1 ? '' : 's') + (st.avg !== null ? ' and keep your grade at ' + st.need + '%+' : '') + ' to unlock it' : 'Your grade is ' + st.avg + '%. You need ' + st.need + '%. Tap to see how to raise it'; })()}</small><span class="cxs-tr"><i style="width:${pct}%"></i></span></span>
              </button>`;
          } else {
            const ring = (() => { const r = 34, cc = 2 * Math.PI * r; return `<svg width="84" height="84" viewBox="0 0 84 84" class="cxs-ring"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--cxs-line)" stroke-width="9"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="#1e90ff" stroke-width="9" stroke-linecap="round" stroke-dasharray="${cc * pct / 100} ${cc}" transform="rotate(-90 42 42)"/><text x="42" y="48" text-anchor="middle">${pct}%</text></svg>`; })();
            const segs = items.slice(0, 40).map(it => { const p = isCourseItemComplete(it) ? 100 : (next && it.id === next.id && courseVideoPos[it.id] && courseItemMinutes(it) ? Math.min(90, Math.round(courseVideoPos[it.id] / 60 / courseItemMinutes(it) * 100)) : 0); return `<i style="background:${p === 100 ? 'var(--cxs-blue,rgb(30,144,255))' : p ? `linear-gradient(90deg,var(--cxs-blue,rgb(30,144,255)) ${p}%,var(--cxs-line) ${p}%)` : 'var(--cxs-line)'}"></i>`; }).join('');
            const nextPos = next ? Number(courseVideoPos[next.id] || 0) : 0;
            const cont = pct === 100 ? `
              <div class="cxs-cont"><small>COURSE COMPLETE</small><h4>You finished every lesson</h4>
                <div class="cxs-row" style="justify-content:space-between;"><span class="cxs-mut">${courseMinutesLabel(S.learned)} learned</span><button onclick="openCourseCertificate('${c.id}')" class="cxs-res">${sv(15)}<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/></svg>Certificate</button></div></div>`
              : next ? `
              <div class="cxs-cont" onclick="openCourseItemDetail('${c.id}','${next.id}')"><small>${S.done.length || nextPos ? 'CONTINUE WHERE YOU LEFT OFF' : 'START HERE'}</small><h4>${escapeHtml(next.title || 'Next lesson')}</h4>
                <div class="cxs-row" style="justify-content:space-between;"><span class="cxs-mut">${[next.duration ? escapeHtml(next.duration) : escapeHtml(courseItemTypeLabel(next.type)), nextPos > 5 ? fmtT(nextPos) + ' watched' : ''].filter(Boolean).join(', ')}</span><button onclick="event.stopPropagation();openCourseItemDetail('${c.id}','${next.id}')" class="cxs-res">${ICO.play}${S.done.length || nextPos ? 'Resume' : 'Start'}</button></div></div>` : '';
            const node = (it) => {
              const isDone = isCourseItemComplete(it), isCur = !!(next && next.id === it.id);
              const q = courseQuizScoreOf(it);
              const sub = isDone ? 'Done' + (q ? ', quiz ' + q.right + '/' + q.total : '')
                : isCur ? (courseVideoPos[it.id] ? 'In progress' : 'Up next')
                : [courseItemTypeLabel(it.type), it.duration].filter(Boolean).join(', ');
              const bar = isCur && courseVideoPos[it.id] && courseItemMinutes(it) ? `<span class="cxs-mini"><i style="width:${Math.min(95, Math.round(courseVideoPos[it.id] / 60 / courseItemMinutes(it) * 100))}%"></i></span>` : '';
              return `<button class="cxs-node ${isDone ? 'done' : isCur ? 'cur' : 'todo'}" onclick="openCourseItemDetail('${c.id}','${it.id}')"><span class="dot">${isDone ? ICO.check : isCur ? ICO.play : ICO.lock}</span><span class="tx"><b>${escapeHtml(it.title || 'Untitled')}</b><small>${escapeHtml(sub)}</small>${bar}</span></button>`;
            };
            const groups = (c.modules || []).map((m, mi) => [`Module ${mi + 1}: ${escapeHtml(m.title || '')}`, m.items || []]).concat([['Final project', c.finalItems || []]]).filter(x => x[1].length);
            // The path: lessons as squircles down a winding trail of paw prints (blue behind you, grey ahead)
            const streak = coursePawStreak(items), grade = courseGradeOf(c);
            body = `
              ${courseWelcomeVideoBlockHTML(c)}
              ${c.description ? `<div class="cxp-desc">${renderRichText(c.description)}</div>` : ''}
              ${groups.length ? coursePawPathHTML(c, next, groups) : `<div class="cx-empty">No lessons have been added to this course yet.</div>`}`;
          }
          const menu = courseOptionsSheetHTML([
            { onclick: `courseDetailMenuOpen=false; shareCourseLink('${c.id}')`, icon: 'share', label: 'Share course' },
            { onclick: `courseDetailMenuOpen=false; openReportClass('course','${escapeForJsAttr(c.id)}','${escapeForJsAttr(c.title)}')`, icon: 'flag', label: 'Report this course' },
            { onclick: `courseDetailMenuOpen=false; leaveCourse('${c.id}')`, icon: 'logout', label: 'End enrollment', red: true }
          ]);
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5 pb-8 cxs-page">
                <div class="-mx-5 ov-sticky-wrap cx-hdr-w cx-hdr-c">${menuOverlayHeader(escapeHtml(c.title), courseDetailMenuOpen, 'toggleCourseDetailMenu', menu, {backFn: 'overlayGoBack', shortDashes: true, dotsMenuIcon: true, titleLeft: true, beforeMenu: courseUpdatesBtnHTML(c, tab === 'engage'), deskCrumb: courseDeskCrumb(c.id)})}</div>
                ${banner}
                <div class="op-pills cx-tabs" style="margin-top:6px;">${tabBtn('lessons', 'Lessons')}${tabBtn('progress', 'Progress')}${tabBtn('resources', 'Resources')}</div>
                ${body}
                <div style="height:24px;"></div>
              </div>
            </div>`;
        }

        // ---- Course page for people who have not enrolled yet ----
        // Copies text with the Clipboard API, falling back to a hidden textarea (works without HTTPS focus rules / on older browsers)
        function copyCourseLinkText(text){
          return new Promise(resolve => {
            const legacy = () => {
              try {
                const ta = document.createElement('textarea');
                ta.value = text; ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
                document.body.appendChild(ta); ta.focus(); ta.select();
                const ok = document.execCommand && document.execCommand('copy');
                ta.remove(); resolve(!!ok);
              } catch (e) { resolve(false); }
            };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => resolve(true)).catch(legacy);
            else legacy();
          });
        }
        function shareCourseLink(id){
          const c = allCourses.find(x => x.id === id); if (!c) return;
          const url = location.origin + location.pathname + '?course=' + encodeURIComponent(id);
          const copy = () => copyCourseLinkText(url).then(ok => openAppAlertModal(ok ? 'Course link copied!' : 'Course link: ' + url));
          // Desktop: the browser's share sheet is unreliable (often does nothing), so copy the link straight away.
          const desktop = typeof isDesktopLayout === 'function' && isDesktopLayout();
          if (!desktop && navigator.share) {
            navigator.share({ title: c.title, text: c.title + ' on Stittch', url }).catch(err => { if (!err || err.name !== 'AbortError') copy(); });
          } else copy();
        }
        // "What is inside" card state (per course): which cards are closed, and whether every module is shown
        const courseWiClosed = {}, courseWiAll = {};
        function rerenderCourseDetail(){ const ov = document.getElementById('overlay'); if (ov) { const sc = ov.querySelector('.overflow-y-auto'); const y = sc ? sc.scrollTop : 0; ov.innerHTML = courseDetailHTML(); const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = y; } }
        // Tapping a module card (or a lesson in it) opens it. The free first module opens for everyone; the rest need enrolling.
        function courseWiCanOpen(c, i){ return i === 0 || enrolledCourseIds.includes(c.id) || (canManageCourse(c) && !coursePreviewAsStudent); }
        function courseWiLocked(c){
          if (coursePreviewAsStudent) { openAppAlertModal('Students open this module after they enroll. The first module is the free preview.'); return; }
          openCourseEnrollForm(c.id);
        }
        function openCourseWi(cid, i){
          const c = allCourses.find(x => x.id === cid); if (!c) return;
          const m = (c.modules || [])[i]; const first = m && (m.items || [])[0];
          if (!courseWiCanOpen(c, i)) { courseWiLocked(c); return; }
          if (first) openCourseItemDetail(cid, first.id);
        }
        function openCourseWiItem(cid, i, itemId){
          const c = allCourses.find(x => x.id === cid); if (!c) return;
          if (!courseWiCanOpen(c, i)) { courseWiLocked(c); return; }
          openCourseItemDetail(cid, itemId);
        }
        function toggleCourseWi(cid, i){ const k = cid + ':' + i; courseWiClosed[k] = !courseWiClosed[k]; rerenderCourseDetail(); }
        function toggleCourseWiAll(cid){ courseWiAll[cid] = !courseWiAll[cid]; rerenderCourseDetail(); }

        function courseDiscoverHTML(c, total){
          const isLive = c.deliveryType === 'live', phone = window.innerWidth < 1100;
          const mods = c.modules || [];
          const tab = (courseDetailTab === 'syllabus' || courseDetailTab === 'resources') ? courseDetailTab : 'overview';
          const tint = cxCoverTint(c);
          const photo = (c.welcomeVideo && c.welcomeVideo.url) ? courseCoverOf(c) : '';   // without a video the cover has its own place below, so the title is not written over it
          const totMin = courseAllItems(c).reduce((n, it) => n + courseItemMinutes(it), 0);
          const stats = [[String(mods.length), mods.length === 1 ? 'Module' : 'Modules', 'purple'], [totMin ? courseMinutesLabel(totMin) : String(total), totMin ? 'Total' : 'Parts', 'blue'], [String(c.enrolledCount || 0), 'Enrolled', 'green']];
          const learnPts = (c.learn || []).filter(Boolean);
          const learnHTML = learnPts.length ? `<div class="cxs-learn"><h4>What you'll learn</h4>${learnPts.map(x => `<div class="li"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1e90ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg><span>${escapeHtml(x)}</span></div>`).join('')}${c.audience ? `<div class="cxs-mut" style="margin-top:8px;">For: ${escapeHtml(c.audience)}</div>` : ''}</div>` : '';
          const tabBtn = (k, label) => `<button onclick="setCourseDetailTab('${k}')" class="filter-pill flex-shrink-0${tab === k ? ' on' : ''}">${label}</button>`;
          const modRow = (m, i) => {
            const n = (m.items || []).length;
            return `
            <button onclick="courseSwitchModule(${i});setCourseDetailTab('syllabus')" class="cx-mod cx-t-${tint}" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;">
              <span class="cx-chip" style="${i === 0 ? '' : 'background:var(--cx-field);color:var(--cx-mut);'}">${i === 0 ? cxIcon('play', 16) : cxIcon('lock', 17)}</span>
              <span style="flex:1;min-width:0;">
                <span style="display:block;font-weight:600;font-size:15px;color:var(--cx-fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Module ${i + 1}: ${escapeHtml(m.title || 'Untitled')}</span>
                <span style="display:block;font-size:12.5px;color:var(--cx-mut);">${n} lesson${n === 1 ? '' : 's'}${i === 0 ? ', Free preview' : ''}</span>
              </span>
              <span style="color:var(--cx-mut);display:flex;">${cxIcon('right', 18)}</span>
            </button>`;
          };
          // "What is inside": cards styled like the minimized call card; open by default, tap the arrow to close
          const wiCard = (m, i) => {
            const its = m.items || [];
            const min = its.reduce((n, it) => n + courseItemMinutes(it), 0);
            const closed = !!courseWiClosed[c.id + ':' + i];
            const sub = its.length + ' part' + (its.length === 1 ? '' : 's') + (min ? ', ' + courseMinutesLabel(min) : '');
            return `<div class="cxw-card">
              <div role="button" tabindex="0" class="cxw-top" onclick="openCourseWi('${c.id}',${i})"><span class="num">${i + 1}</span><span class="tx"><b><span class="tt">${escapeHtml(m.title || 'Untitled')}</span>${i === 0 ? '<span class="free">Free preview</span>' : ''}</b><small>${sub}</small></span><span class="chev" role="button" aria-label="Show or hide lessons" onclick="event.stopPropagation();toggleCourseWi('${c.id}',${i})"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${closed ? '<path d="M6 9l6 6 6-6"/>' : '<path d="M6 15l6-6 6 6"/>'}</svg></span></div>
              ${closed || !its.length ? '' : `<div class="cxw-ls">${its.map(it => `<div class="li" onclick="openCourseWiItem('${c.id}',${i},'${it.id}')" style="cursor:pointer;"><span>${escapeHtml(it.title || 'Untitled')}</span><em>${escapeHtml(it.duration || courseItemTypeLabel(it.type))}</em></div>`).join('')}</div>`}
            </div>`;
          };
          const totMods = mods.length, shown = courseWiAll[c.id] ? mods : mods.slice(0, 4);
          const wiHTML = !totMods ? '' : `<div class="cxs-sec" style="margin:18px 2px 2px;">What is inside</div><div class="cxs-mut" style="margin:0 2px 12px;">${totMods} module${totMods === 1 ? '' : 's'}, ${total} part${total === 1 ? '' : 's'}${totMin ? ', ' + courseMinutesLabel(totMin) : ''}</div>${shown.map((m, i) => wiCard(m, i)).join('')}${totMods > 4 ? `<button type="button" class="cxw-all" onclick="toggleCourseWiAll('${c.id}')">${courseWiAll[c.id] ? 'Show fewer' : 'See all ' + totMods + ' modules'}</button>` : ''}`;
          let body = '';
          if (tab === 'resources') {
            body = courseResourcesTabHTML(c, false);
          } else if (tab === 'syllabus') {
            body = !mods.length ? `<div class="cx-empty">No modules have been added to this course yet.</div>` : `
              <div style="margin-top:6px;">${mods.map((m, i) => wiCard(m, i)).join('')}</div>
              ${mods[0] && (mods[0].items || []).length ? `
                <div class="cx-sec"><h3>Free preview: ${escapeHtml(mods[0].title || 'Module 1')}</h3></div>
                ${mods[0].items.map(it => courseItemCardHTML(c, it)).join('')}` : ''}
              ${(c.finalItems && c.finalItems.length) ? `<div class="cx-sec"><h3>Final project</h3></div><div class="cx-empty"><div style="display:flex;justify-content:center;margin-bottom:8px;">${cxIcon('lock', 22)}</div>Enroll to unlock the final project.</div>` : ''}`;
          } else {
            body = `
              ${courseWelcomeVideoBlockHTML(c)}
              <div style="font-size:14px;line-height:1.6;color:var(--cx-sub);margin-bottom:6px;">${renderRichText(c.description || '')}</div>
              ${learnHTML}
              ${courseLiveSectionHTML(c)}
              ${wiHTML}
              <div class="cx-report-row" style="margin-top:14px;"><button onclick="openReportClass('course','${escapeForJsAttr(c.id)}','${escapeForJsAttr(c.title)}')" style="font-size:12px;font-weight:600;color:var(--cx-mut);display:inline-flex;align-items:center;gap:6px;">${Icon('flag', 'w-3 h-3')} Report this course</button></div>`;
          }
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative cx-detail-root">
              ${phone ? '' : `<button onclick="${coursePreviewAsStudent ? 'exitCoursePreview()' : 'overlayGoBack()'}" aria-label="Back" class="cx-detail-back absolute flex items-center justify-center rounded-full" style="top:14px;left:16px;width:40px;height:40px;z-index:30;background:#ffffff;box-shadow:0 2px 10px rgba(11,31,63,.18);color:#1e90ff;">${Icon('arrowLeft', 'w-5 h-5')}</button>`}
              <div class="flex-1 overflow-y-auto no-scrollbar" style="padding:0 20px 120px;">
                <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr" style="margin-left:-20px;margin-right:-20px;"><div class="ws-crumb">${courseDeskCrumb(c.id).map((x, i, a) => (i === a.length - 1 || !x[1]) ? `<b>${x[0]}</b>` : `<button type="button" onclick="${x[1]}">${x[0]}</button>`).join('<i>|</i>')}</div></div>
                ${phone ? `
                <div class="ov-sticky-wrap crs-top" style="margin:0 -20px;">${overlayHeader('', '20px', coursePreviewAsStudent ? 'exitCoursePreview()' : 'overlayGoBack()', null, { hideOnScroll: true })}</div>
                <h1 class="crs-name">${escapeHtml(c.title)}</h1>
                <div class="crs-by"><button type="button" onclick="openCourseEnrolledPeople('${c.id}')">${escapeHtml(stitchOrgName(c.org))}</button>
                  <span>${[mods.length + (mods.length === 1 ? ' module' : ' modules'), totMin ? courseMinutesLabel(totMin) : '', (c.enrolledCount || 0) + ' enrolled', coursePriceLabel(c), isLive ? 'Live sessions' : ''].filter(Boolean).map(x => escapeHtml(x)).join(', ')}</span></div>` : `
                <div class="cx-detail-gap" style="height:64px;"></div>
                <div class="cx-hero cx-t-${tint}${photo ? '' : ' cx-hero-plain'}" style="min-height:${photo ? '220px' : '0'};display:flex;flex-direction:column;">
                  ${photo ? `<img class="photo" src="${escapeHtml(photo)}" alt=""><div class="shade"></div>` : ''}
                  <div style="display:flex;gap:8px;align-items:center;">${isLive ? `<span class="cx-badge">Live sessions</span>` : ''}<span class="cx-badge" style="margin-left:auto;">${escapeHtml(coursePriceLabel(c))}</span></div>
                  <div style="margin-top:auto;padding-top:${photo ? '46px' : '10px'};">
                    <div class="ttl">${escapeHtml(c.title)}</div>
                    <button onclick="openCourseEnrolledPeople('${c.id}')" class="sub" style="display:block;text-align:left;">by ${escapeHtml(stitchOrgName(c.org))}</button>
                  </div>
                </div>
                <div class="cx-stats">${stats.map(([v, l, t]) => `<div class="cx-stat cx-t-${t}"><small>${l}</small><b>${escapeHtml(v)}</b></div>`).join('')}</div>`}
                <div class="op-pills cx-tabs">${tabBtn('overview', 'Overview')}${tabBtn('syllabus', 'Syllabus')}${tabBtn('resources', 'Resources')}</div>
                ${body}
              </div>
              <div class="cx-fl">
                ${coursePreviewAsStudent ? '' : `<button onclick="shareCourseLink('${c.id}')" aria-label="Share" class="cx-btn w" style="width:52px;padding:0;">${cxIcon('share', 20)}</button>`}
                <button onclick="${coursePreviewAsStudent ? 'exitCoursePreview()' : `openCourseEnrollForm('${c.id}')`}" class="cx-btn p">${coursePreviewAsStudent ? 'Exit preview' : 'Enroll' + (courseIsPaid(c) ? ' for ' + escapeHtml(coursePriceLabel(c)) : ' for free')}</button>
              </div>
            </div>`;
        }

        // ---- Live sessions on the course page ----
        function openScheduleCourseSession(courseId){
          if (!canManageCourse(courseId)) return;
          scheduleLectureCourseId = courseId;
          openOverlay('scheduleLecture');
        }
        function startCourseSessionNow(courseId){
          const c = allCourses.find(x => x.id === courseId);
          if (!c || !canManageCourse(c)) return;
          const cls = courseVirtualClass(courseId);
          const lecture = { id: 'lec-' + Date.now(), title: c.title + ': Live Session', date: '', time: '', status: 'live' };
          cls.lectures.unshift(lecture);
          queueSaveClassRemote(cls);
          ringClassMembersForLecture(cls, lecture);
          joinLiveLecture(lecture.id, cls.id);
        }
        function cancelCourseSession(courseId, id){
          const c = allCourses.find(x => x.id === courseId);
          if (!c || !canManageCourse(c)) return;
          c.liveSessions = (c.liveSessions || []).filter(l => l.id !== id);
          queueSaveClassRemote(courseVirtualClass(courseId));
          const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseDetailHTML();
        }
        function courseSessionWhenLabel(l){
          if (!l.date) return 'Live now';
          const d = new Date(l.date + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0);
          const diff = Math.round((d - t) / 86400000);
          const day = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : formatReminderDate(l.date);
          return day + ', ' + formatTime12(l.time);
        }
        function courseSessionCardHTML(c, l, mgr, enrolled){
          const vid = 'course:' + c.id;
          const isLive = l.status === 'live';
          const mine = typeof liveLectureState !== 'undefined' && liveLectureState.connected && liveLectureState.lectureId === l.id;
          const canJoin = mgr || enrolled;
          const joinBtn = (label) => `<button onclick="event.stopPropagation();${mine ? 'resumeLecture()' : `joinLiveLecture('${l.id}','${vid}')`}" class="text-xs font-bold px-4 py-2 rounded-full text-white flex-shrink-0" style="background:${NAVY};">${mine ? 'Return' : label}</button>`;
          const kicker = isLive ? `<span class="text-[10px] font-bold uppercase" style="color:#dc2626;">Live now</span>` : '';
          const right = isLive
            ? (canJoin ? joinBtn('Join') : `<button onclick="event.stopPropagation();openCourseEnrollForm('${c.id}')" class="text-xs font-bold px-4 py-2 rounded-full text-white flex-shrink-0" style="background:${NAVY};">Enrol to join</button>`)
            : lectureCountdownSlotHTML(l, mgr, vid);
          return `
            <div class="call-min-card rounded-2xl overflow-hidden bg-white mb-3">
              <div class="flex items-center gap-3 px-4 py-3 select-none">
                <div class="flex-1 min-w-0">
                  ${kicker}
                  <div class="text-sm font-semibold text-gray-900 truncate font-display">${escapeHtml(l.title)}</div>
                  <div class="text-xs text-gray-500 truncate">${isLive ? 'Join the live class' : escapeHtml(courseSessionWhenLabel(l))}</div>
                </div>
                ${right}
              </div>
              ${(mgr && !isLive) ? `<div class="call-min-actions flex items-center border-t border-gray-100"><button onclick="cancelCourseSession('${c.id}','${l.id}')" class="flex-1 py-2.5 text-xs font-semibold text-red-500" style="color:#ef4444;">Cancel session</button></div>` : ''}
            </div>`;
        }
        function courseLiveSectionHTML(c){
          const mgr = canManageCourse(c) && !coursePreviewAsStudent;
          const enrolled = enrolledCourseIds.includes(c.id);
          const list = (c.liveSessions || []).filter(l => !lectureIsExpired(l)).sort((a, b) => (b.status === 'live') - (a.status === 'live') || (a.date + a.time).localeCompare(b.date + b.time));
          const pills = (mgr && c.deliveryType === 'live') ? `
            <div class="flex gap-2 mb-3 fc-pills">
              <button onclick="startCourseSessionNow('${c.id}')" class="filter-pill nowrap-pill flex-1 justify-center">${Icon('video','w-4 h-4')} Start Session</button>
              <button onclick="openScheduleCourseSession('${c.id}')" class="filter-pill nowrap-pill flex-1 justify-center">${Icon('calendar','w-4 h-4')} Schedule one</button>
            </div>` : '';
          const recs = (canManageCourse(c) || enrolled) ? classRecordingsListHTML({ callLog: c.liveLog }) : '';
          if (!pills && !list.length && !recs) return '';
          return `<div class="mb-2">${pills}${list.map(l => courseSessionCardHTML(c, l, mgr, enrolled)).join('')}${recs}</div>`;
        }

        function courseResourcesTabHTML(course, enrolled){
          const resources = course.resources || [];
          const isAdmin = canManageCourse(course);
          const addResourceButton = isAdmin ? `
            <button onclick="openEngageAddResource('${course.id}')" class="w-full flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500 mb-4">
              ${Icon('plus','w-3.5 h-3.5')} Add Resource
            </button>` : '';
          if (!resources.length) {
            return `${addResourceButton}<div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">No extra resources have been added to this course yet.</div>`;
          }
          if (!enrolled && !isAdmin) {
            return `
              <button onclick="openCourseEnrollForm('${course.id}')" class="w-full flex items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm text-white mb-5" style="background:rgba(30,144,255,0.85);">
                ${Icon('plus','w-4 h-4')} Enroll to unlock resources
              </button>
              <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">
                <div class="flex justify-center mb-2 text-gray-400">${Icon('lock','w-6 h-6')}</div>
                ${resources.length} resource${resources.length === 1 ? '' : 's'} available after enrolling.
              </div>`;
          }
          return addResourceButton + resources.map(r => `
            <a href="${r.url ? escapeHtml(r.url) : '#'}" target="_blank" rel="noopener" class="flat-row flex items-center gap-3 bg-white rounded-3xl p-4 mb-3 shadow-sm border border-gray-100 ${r.url ? '' : 'pointer-events-none opacity-60'}">
              <div class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};">${Icon(courseResInfo(r.type)[2],'w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(r.title || 'Untitled resource')}</div>
                <div class="text-xs text-gray-400">${courseResInfo(r.type)[1]}${r.fileName ? ', ' + escapeHtml(r.fileName) : ''}${r.duration ? ', ' + escapeHtml(r.duration) : ''}${r.url ? '' : ', No link added yet'}</div>
              </div>
              ${r.url ? `<span class="text-gray-400 flex-shrink-0">${Icon('download','w-4 h-4')}</span>` : ''}
            </a>`).join('');
        }

        // Resource kinds: Video, Audio, Book, Notes, File. Book / Notes / File can be an uploaded document or a link.
        const COURSE_RES_TYPES = [['video','Video','video'],['audio','Audio','mic'],['book','Book','book'],['notes','Notes','doc'],['file','File','file']];
        function courseResInfo(type){ return COURSE_RES_TYPES.find(t => t[0] === type) || COURSE_RES_TYPES[0]; }
        function courseResIsDoc(type){ return type === 'book' || type === 'notes' || type === 'file'; }

        function openEngageAddResource(courseId){
          if (!canManageCourse(courseId)) return;
          openCourseAddResource(courseId);
        }

        // ---- Standalone "Add/Edit Resource" page (opened from the Resources tab or the Create
        // Course form) ----
        let courseResourcePageCourseId = null;
        let courseResourcePageEditIndex = null;
        let courseResourcePageDraft = null;

        function openCourseAddResource(courseId, editIndex){
          if (!canManageCourse(courseId)) return;
          const c = courseForEditorPages(courseId);
          if (!c) return;
          rememberNewCourseScroll(courseId);
          courseResourcePageCourseId = courseId;
          const existing = (editIndex !== undefined && editIndex !== null) ? (c.resources || [])[editIndex] : null;
          courseResourcePageEditIndex = existing ? editIndex : null;
          courseResourcePageDraft = existing
            ? { title: existing.title || '', type: courseResInfo(existing.type)[0], url: existing.url || '', duration: existing.duration || '', fileName: existing.fileName || '', uploading: false }
            : { title: '', type: 'video', url: '', duration: '', fileName: '', uploading: false };
          openOverlay('courseAddResource');
        }

        function updateCourseResourcePageField(field, value){
          if (courseResourcePageDraft) courseResourcePageDraft[field] = value;
        }

        // Restyles the two type pills in place (no re-render) so the page and keyboard never jump.
        function setCourseResourcePageType(type){
          if (!courseResourcePageDraft) return;
          courseResourcePageDraft.type = type;
          rerenderCourseResourcePage();
        }
        function rerenderCourseResourcePage(){
          const ov = document.getElementById('overlay'); if (!ov) return;
          const sc = ov.querySelector('.overflow-y-auto'); const top = sc ? sc.scrollTop : 0;
          ov.innerHTML = courseAddResourcePageHTML();
          const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top;
        }
        function pickCourseResourceFile(){ const i = document.getElementById('course-res-file-input'); if (i) { i.value = ''; i.click(); } }
        function handleCourseResourceFile(e){
          const file = e.target.files && e.target.files[0];
          const d = courseResourcePageDraft;
          if (!file || !d) return;
          if (file.size > 50 * 1024 * 1024) { openAppAlertModal('This file is bigger than 50 MB. Please upload a smaller file or add a link instead.'); return; }
          d.fileName = file.name; d.uploading = true; d.url = '';
          if (!d.title.trim()) d.title = file.name.replace(/\.[^.]+$/, '');
          rerenderCourseResourcePage();
          uploadCourseItemMediaToStorage(file, 'res' + Date.now() + Math.random().toString(36).slice(2,6)).then(url => {
            if (courseResourcePageDraft !== d) return;
            d.uploading = false;
            if (url) d.url = url; else { d.fileName = ''; openAppAlertModal("We couldn't upload that file. Check your connection and try again."); }
            rerenderCourseResourcePage();
          });
        }
        function removeCourseResourceFile(){ const d = courseResourcePageDraft; if (!d) return; d.fileName = ''; d.url = ''; d.uploading = false; rerenderCourseResourcePage(); }

        function cancelCourseResourcePage(){
          returnToCourseEngage(courseResourcePageCourseId, 'resources');
        }

        function confirmCourseResourcePage(){
          const d = courseResourcePageDraft;
          const c = courseForEditorPages(courseResourcePageCourseId);
          if (!d || !c) return;
          if (d.uploading) { openAppAlertModal('Your file is still uploading. Please wait a moment.'); return; }
          if (!d.title.trim()) { openAppAlertModal('Please add a title for this resource.'); return; }
          const isDraft = courseResourcePageCourseId === DRAFT_COURSE_ID;
          if (!c.resources) c.resources = [];
          const clean = { title: d.title.trim(), type: d.type, url: (d.url || '').trim(), duration: courseResIsDoc(d.type) ? '' : (d.duration || '').trim(), fileName: courseResIsDoc(d.type) ? (d.fileName || '') : '' };
          if (courseResourcePageEditIndex !== null && c.resources[courseResourcePageEditIndex]) {
            c.resources[courseResourcePageEditIndex] = Object.assign({}, c.resources[courseResourcePageEditIndex], clean);
          } else {
            c.resources.push(Object.assign({ id: 'res' + Date.now() + Math.random().toString(36).slice(2,6) }, clean));
          }
          if (!isDraft) postCourseInsertRemote(c);
          returnToCourseEngage(courseResourcePageCourseId, 'resources');
        }

        function courseAddResourcePageHTML(){
          const d = courseResourcePageDraft;
          if (!d || !courseForEditorPages(courseResourcePageCourseId)) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const isEditing = courseResourcePageEditIndex !== null;
          const isDoc = courseResIsDoc(d.type);
          const typeBtn = (key, label, icon) => `<button data-res-type="${key}" onclick="setCourseResourcePageType('${key}')" class="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full text-xs font-bold ${d.type === key ? 'text-white' : 'bg-gray-100 text-gray-500'}" style="${d.type === key ? `background:${NAVY};` : ''}">${Icon(icon,'w-3.5 h-3.5')} ${label}</button>`;
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader(isEditing ? 'Edit Resource' : 'Add Resource', '20px', 'cancelCourseResourcePage()', null, { center: true, pb: '20px', deskCrumb: courseDeskCrumb(courseResourcePageCourseId, isEditing ? 'Edit resource' : 'Add resource') })}
            <div class="px-5 pb-8">
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Title</label>
                <input type="text" value="${escapeHtml(d.title)}" oninput="updateCourseResourcePageField('title', this.value)" placeholder="Resource title" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Type</label>
                <div class="cx-res-types">${COURSE_RES_TYPES.map(t => typeBtn(t[0], t[1], t[2])).join('')}</div>
              </div>
              <div class="mb-4">
                ${isDoc ? `
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">File</label>
                <input type="file" id="course-res-file-input" class="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip" onchange="handleCourseResourceFile(event)">
                ${d.fileName ? `<div class="cx-res-file"><span class="ic">${Icon(courseResInfo(d.type)[2],'w-5 h-5')}</span><span class="tx"><b>${escapeHtml(d.fileName)}</b><small>${d.uploading ? '<span class="cx-btn-spin dk"></span>Uploading...' : 'Uploaded'}</small></span>${d.uploading ? '' : `<button type="button" onclick="removeCourseResourceFile()" class="rm">Remove</button>`}</div>`
                  : `<button type="button" onclick="pickCourseResourceFile()" class="cx-res-up">${Icon('upload','w-5 h-5')}<span><b>Upload a file</b><small>PDF, Word, PowerPoint, Excel or text, up to 50 MB</small></span></button>`}
              </div>
              ${d.fileName ? '' : `<div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Or add a link</label>
                <input type="text" value="${escapeHtml(d.url)}" oninput="updateCourseResourcePageField('url', this.value)" placeholder="Link to the book, notes or file" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none" autocapitalize="none" autocorrect="off">
              </div>`}` : `
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Link</label>
                <input type="text" value="${escapeHtml(d.url)}" oninput="updateCourseResourcePageField('url', this.value)" placeholder="Link (video, direct file, etc.)" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none" autocapitalize="none" autocorrect="off">
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Duration <span class="normal-case font-medium text-gray-400">(optional)</span></label>
                <input type="text" value="${escapeHtml(d.duration)}" oninput="updateCourseResourcePageField('duration', this.value)" placeholder="e.g. 12 min" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>`}
            </div>
            </div>
            ${courseEditorFooterHTML(d.uploading ? '<span class="cx-btn-spin"></span>Uploading...' : (isEditing ? 'Save Changes' : 'Add Resource'), d.uploading ? '' : 'confirmCourseResourcePage()')}`;
        }

        // ---- Course "Engage" tab (posts, quizzes, assignments) ----
        function courseEngageItems(course){
          const out = [];
          (course.modules || []).forEach((m, mi) => {
            (m.items || []).forEach((it, ii) => {
              out.push({ mi, ii, moduleTitle: m.title, item: it });
            });
          });
          return out;
        }

        function openEngageItem(courseId, mi, ii){
          if (!canManageCourse(courseId)) return;
          openCourseEditItemPage(courseId, mi, ii);
        }

        function openEngageAddModule(courseId){
          if (!canManageCourse(courseId)) return;
          openCourseAddModule(courseId);
        }

        function openEngageAddItem(courseId, type){
          if (!canManageCourse(courseId)) return;
          openCourseAddItemPage(courseId, type);
        }

        function courseEngageQuizAssignmentSectionHTML(course){
          if (!canManageCourse(course)) return '';
          const items = courseEngageItems(course);
          const typeIcon = { video:'video', image:'image', audio:'mic', reading:'book', assignment:'doc', project:'book', practiceQuiz:'quiz', gradedQuiz:'quiz' };
          const add = (label, js) => `<button onclick="${js}" class="op-pill op-add">${opIcon('plus')}${label}</button>`;
          return `
            <div class="op-pills" style="margin:4px 0 6px;">
              ${add('Module', `openEngageAddModule('${course.id}')`)}${add('Part', `openEngageAddItem('${course.id}','video')`)}${add('Quiz', `openEngageAddItem('${course.id}','gradedQuiz')`)}${add('Assignment', `openEngageAddItem('${course.id}','assignment')`)}${add('Project', `openEngageAddItem('${course.id}','project')`)}
            </div>
            <div class="op-sec">Parts, quizzes and projects</div>
            ${items.length ? items.map(({ mi, ii, moduleTitle, item }) => `
              <button onclick="openEngageItem('${course.id}', ${mi}, ${ii})" class="op-prow">
                <span class="op-ric">${opIcon(courseItemIsQuiz(item.type) ? 'quiz' : (typeIcon[item.type] || 'doc'))}</span>
                <span class="tx"><b>${escapeHtml(item.title || 'Untitled')}</b><small>${[courseItemTypeLabel(item.type), item.duration, moduleTitle].filter(Boolean).map(escapeHtml).join(', ')}</small></span>
                <span class="op-chev">${opIcon('chev')}</span>
              </button>`).join('') : `<div class="op-empty">No parts, quizzes, assignments or projects yet. Add one above.</div>`}`;
        }

        function courseEngageTabHTML(course){
          const list = course.announcements || [];
          const isAdmin = canManageCourse(course);
          const when = ts => { try { return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
          return `<div class="op-pg">
            ${courseEngageQuizAssignmentSectionHTML(course)}
            <div class="op-sec op-sec-row">Announcements${isAdmin ? `<button class="op-link" onclick="openCourseAnnounceSheet('${course.id}')">New</button>` : ''}</div>
            ${list.length ? list.slice().reverse().map((a, revIdx) => {
              const i = list.length - 1 - revIdx;
              return `<div class="op-prow op-ann"><span class="op-ric">${opIcon('bell')}</span><span class="tx"><b>${escapeHtml(a.text)}</b><small>${escapeHtml(isAdmin ? 'You' : TEAM_STITCH_TEACHER)}, ${escapeHtml(when(a.timestamp))}</small></span>${isAdmin ? `<button class="op-link" onclick="deleteCourseAnnouncement('${course.id}', ${i})">Delete</button>` : ''}</div>`;
            }).join('') : `<div class="op-empty">No announcements yet.${isAdmin ? ' Tap New to post one for everyone in the course.' : ''}</div>`}
          </div>`;
        }

        // ---- Standalone "Add Module" page (opened from the Engage tab) ----
        function returnToCourseEngage(courseId, tab){
          if (courseAddModuleReturn && courseAddModuleDraft && courseId === courseAddModuleCourseId) {
            courseAddModuleDraft.step = 2;
            openOverlay('courseAddModule');
            return;
          }
          if (courseId === DRAFT_COURSE_ID) {
            // Back to the Create/Edit Course form with everything typed so far, at the same scroll
            // spot
            openOverlay('newCourse');
            const keep = newCourseFormScrollTop;
            setTimeout(() => { const el = document.querySelector('#overlay .overflow-y-auto'); if (el) el.scrollTop = keep; }, 0);
            return;
          }
          currentCourseId = courseId;
          courseDetailTab = tab || 'engage';
          openOverlay('courseDetail');
        }

        let courseAddModuleCourseId = null;
        let courseAddModuleDraft = null;

        function openCourseAddModule(courseId){
          if (!canManageCourse(courseId)) return;
          courseAddModuleCourseId = courseId;
          courseAddModuleDraft = { title: '', description: '', step: 1, moduleId: null };
          courseAddModuleReturn = false;
          rememberNewCourseScroll(courseId);
          openOverlay('courseAddModule');
        }

        function rememberNewCourseScroll(courseId){
          if (courseId !== DRAFT_COURSE_ID) return;
          const el = document.querySelector('#overlay .overflow-y-auto');
          newCourseFormScrollTop = el ? el.scrollTop : 0;
        }

        function updateCourseAddModuleField(field, value){
          courseAddModuleDraft[field] = value;
          if (field === 'description') refreshDescCounter('course-add-module-desc-count', value);
        }

        let courseAddModuleReturn = false;   // true while adding parts from step 2, so the part page comes back here
        function courseAddModuleTarget(){
          const c = courseForEditorPages(courseAddModuleCourseId);
          const d = courseAddModuleDraft;
          if (!c || !d || !d.moduleId) return { c, m: null, mi: -1 };
          let mi = (c.modules || []).findIndex(m => m.id === d.moduleId);
          if (mi < 0 && d.step === 2) {   // a refresh replaced the course: put the new module back
            if (!c.modules) c.modules = [];
            c.modules.push({ id: d.moduleId, title: (d.title || '').trim(), description: (d.description || '').trim(), items: [] });
            mi = c.modules.length - 1;
          }
          return { c, m: mi > -1 ? c.modules[mi] : null, mi };
        }
        function cancelCourseAddModule(){
          const d = courseAddModuleDraft;
          if (d && d.step === 2) { d.step = 1; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseAddModuleHTML(); return; }
          // leaving before saving: drop the module made at step 1 if it still has no parts
          const t = courseAddModuleTarget();
          if (t.m && !(t.m.items || []).length) { t.c.modules.splice(t.mi, 1); if (courseAddModuleCourseId !== DRAFT_COURSE_ID) postCourseInsertRemote(t.c); }
          courseAddModuleReturn = false;
          returnToCourseEngage(courseAddModuleCourseId);
        }
        function saveCourseAddModule(){
          const t = courseAddModuleTarget();
          if (t.c && courseAddModuleCourseId !== DRAFT_COURSE_ID) postCourseInsertRemote(t.c);
          courseAddModuleReturn = false;
          returnToCourseEngage(courseAddModuleCourseId);
        }
        function openCourseAddItemForModule(type){
          const t = courseAddModuleTarget();
          if (!t.m) return;
          courseAddModuleReturn = true;
          openCourseAddItemPage(courseAddModuleCourseId, type);
          courseItemPageModuleIndex = t.mi;
          const ov = document.getElementById('overlay'); if (ov && typeof courseAddItemPageHTML === 'function') ov.innerHTML = courseAddItemPageHTML();
        }
        function removeCourseAddModulePart(ii){
          const t = courseAddModuleTarget();
          if (!t.m) return;
          openAppConfirmModal('Remove this part?', "It will be taken out of this module.", 'Remove', function(){
            t.m.items.splice(ii, 1);
            if (courseAddModuleCourseId !== DRAFT_COURSE_ID) postCourseInsertRemote(t.c);
            const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseAddModuleHTML();
          });
        }

        function confirmCourseAddModule(){
          if (!courseAddModuleDraft.title.trim()) { openAppAlertModal('Please add a module title.'); return; }
          if (countDescWords(courseAddModuleDraft.description) < COURSE_DESC_MIN_WORDS) { openAppAlertModal('Please add a description of at least ' + COURSE_DESC_MIN_WORDS + ' words (currently ' + countDescWords(courseAddModuleDraft.description) + ').'); return; }
          const c = courseForEditorPages(courseAddModuleCourseId);
          if (!c) return;
          if (!c.modules) c.modules = [];
          const d = courseAddModuleDraft;
          const t = courseAddModuleTarget();
          if (t.m) { t.m.title = d.title.trim(); t.m.description = (d.description || '').trim(); }
          else {
            d.moduleId = 'mod' + Date.now() + Math.random().toString(36).slice(2,6);
            c.modules.push({ id: d.moduleId, title: d.title.trim(), description: (d.description || '').trim(), items: [] });
          }
          // save it now so a background refresh can't drop it while parts are being added
          if (courseAddModuleCourseId !== DRAFT_COURSE_ID) postCourseInsertRemote(c);
          // step 2: add the parts
          d.step = 2;
          const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseAddModuleHTML();
          const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0;
        }

        // Same pinned "Add" pill on every Add/Edit page (module, part, quiz...), so it never jumps
        // around
        function courseEditorFooterHTML(label, onclick, iconHtml){
          return `
            <div class="flex-shrink-0 w-full px-5 cx-edfoot" style="padding-top:10px;padding-bottom:max(22px, env(safe-area-inset-bottom));">
              <div class="max-w-2xl mx-auto">
                <button onclick="${onclick}" class="pill-cta w-full inline-flex items-center justify-center gap-2 text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">${iconHtml || ''}${label}</button>
              </div>
            </div>`;
        }

        function courseAddModuleHTML(){
          const d = courseAddModuleDraft;
          const bar = (n) => `<div class="cam-step"><i><b class="${n === 1 ? 'on' : 'done'}"></b><b class="${n === 2 ? 'on' : ''}"></b></i>Step ${n} of 2: ${n === 1 ? 'About' : 'Parts'}</div>`;
          if (d.step === 2) {
            const t = courseAddModuleTarget();
            if (!t.m) { d.step = 1; return courseAddModuleHTML(); }
            const items = t.m.items || [];
            const sv = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
            const tIco = { video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', gradedQuiz: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>', practiceQuiz: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>', assignment: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', project: '<path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>' };
            const meta = it => [courseItemTypeLabel(it.type), courseItemIsQuiz(it.type) ? ((it.questions || []).length + ' question' + ((it.questions || []).length === 1 ? '' : 's')) : it.duration].filter(Boolean).join(', ');
            return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Add Module', '20px', 'cancelCourseAddModule()', null, { center: true, pb: '20px', titleClass: 'cam-title', deskCrumb: courseDeskCrumb(courseAddModuleCourseId, 'Add module') })}
            <div class="px-5 pb-8">
              ${bar(2)}
              <div class="cam-head"><small>MODULE ${t.mi + 1}</small><b>${escapeHtml(t.m.title || 'Untitled')}</b></div>
              <div class="flex items-center justify-between" style="margin:4px 0 10px;"><span style="font-size:15px;font-weight:600;" class="text-gray-900">Parts in this module</span>
                <button type="button" onclick="openCourseAddSheet('${courseAddModuleCourseId}', true)" class="cc-add-btn"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Add</button></div>
              ${items.map((it, ii) => `<div class="cam-part"><span class="n">${sv}${tIco[it.type] || tIco.assignment}</svg></span><span style="flex:1;min-width:0;"><b>${escapeHtml(it.title || 'Untitled')}</b><small>${escapeHtml(meta(it))}</small></span><button type="button" onclick="removeCourseAddModulePart(${ii})" aria-label="Remove" class="x">${sv}<path d="M18 6L6 18M6 6l12 12"/></svg></button></div>`).join('')}
              <div class="cam-empty">${items.length ? 'Tap Add for another video, quiz, assignment or project' : 'No parts yet. Tap Add to put a video, quiz, assignment or project in this module.'}</div>
              ${items.length ? '' : `<button type="button" onclick="saveCourseAddModule()" class="w-full" style="margin-top:14px;height:44px;font-size:14px;font-weight:600;color:#6b7a90;">Save without parts</button>`}
            </div>
            </div>
            ${courseEditorFooterHTML('Save module', 'saveCourseAddModule()', '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>')}`;
          }
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Add Module', '20px', 'cancelCourseAddModule()', null, { center: true, pb: '20px', titleClass: 'cam-title', deskCrumb: courseDeskCrumb(courseAddModuleCourseId, 'Add module') })}
            <div class="px-5 pb-8">
              ${bar(1)}
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Module Title</label>
                <input type="text" value="${escapeHtml(d.title)}" oninput="updateCourseAddModuleField('title', this.value)" placeholder="e.g. Introduction to Elasticity" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>
              <div class="mb-5">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Description <span style="color:#ef4444;">*</span></label>
                ${richTextToolbarHTML('formatCourseModuleDesc', { simple: true })}
                <textarea id="course-add-module-desc" oninput="updateCourseAddModuleField('description', this.value)" placeholder="What will students do in this module?" rows="3" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none resize-none">${escapeHtml(d.description || '')}</textarea>
                ${descCounterHTML('course-add-module-desc-count', d.description)}
              </div>
            </div>
            </div>
            ${courseEditorFooterHTML('Next: add parts', 'confirmCourseAddModule()')}`;
        }

        // ---- Standalone "Add/Edit Part" page (video, picture, reading, assignment, project, or
        // quiz) ----
        let courseItemPageCourseId = null;
        let courseItemPageModuleIndex = 0;
        let courseItemPageOriginalModuleIndex = null;
        let courseItemPageOriginalItemIndex = null;
        let courseItemPageDraft = null;

        function openCourseAddItemPage(courseId, type){
          courseQuizImport = null; courseItemPageShowAllQs = false;
          courseItemPageMenuOpen = false;
          if (!canManageCourse(courseId)) return;
          const c = courseForEditorPages(courseId);
          if (!c) return;
          rememberNewCourseScroll(courseId);
          if (!c.modules) c.modules = [];
          if (!c.modules.length) c.modules.push({ id: 'mod' + Date.now() + Math.random().toString(36).slice(2,6), title: 'Module 1', description: '', items: [] });
          courseItemPageCourseId = courseId;
          courseItemPageModuleIndex = c.modules.length - 1;
          courseItemPageOriginalModuleIndex = null;
          courseItemPageOriginalItemIndex = null;
          courseItemPageDraft = { title:'', type: type || 'video', duration:'', description:'', questions:[], randomCount:0, passMark:50, mediaUrl:null, mediaType:null, mediaFileName:null, mediaUploading:false };
          openOverlay('courseAddItemPage');
        }

        function openCourseEditItemPage(courseId, mi, ii){
          courseQuizImport = null; courseItemPageShowAllQs = false;
          courseItemPageMenuOpen = false;
          if (!canManageCourse(courseId)) return;
          const c = courseForEditorPages(courseId);
          if (!c) return;
          rememberNewCourseScroll(courseId);
          const it = c.modules[mi] && c.modules[mi].items[ii];
          if (!it) return;
          courseItemPageCourseId = courseId;
          courseItemPageModuleIndex = mi;
          courseItemPageOriginalModuleIndex = mi;
          courseItemPageOriginalItemIndex = ii;
          courseItemPageDraft = {
            title: it.title || '',
            type: it.type || 'video',
            duration: it.duration || '',
            description: it.description || '',
            questions: (it.questions || []).map(q => ({ text:q.text || '', options:(q.options || ['', '', '', '']).slice(), correct:q.correct || 0 })),
            randomCount: parseInt(it.randomCount, 10) || 0,
            passMark: coursePassMarkOf(it),
            mediaUrl: it.mediaUrl || null,
            mediaType: it.mediaType || null,
            mediaFileName: it.mediaFileName || null,
            mediaUploading: false,
          };
          openOverlay('courseAddItemPage');
        }

        function rerenderCourseItemPage(){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const prevScrollEl = ov.querySelector('.overflow-y-auto');
          const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
          ov.innerHTML = courseAddItemPageHTML();
          const newScrollEl = ov.querySelector('.overflow-y-auto');
          if (newScrollEl) newScrollEl.scrollTop = prevScrollTop;
        }

        function updateCourseItemPageField(field, value){
          courseItemPageDraft[field] = value;
          if (field === 'description') refreshDescCounter('course-item-page-desc-count', value);
        }

        function setCourseItemPageType(type){
          courseItemPageDraft.type = type;
          rerenderCourseItemPage();
        }

        function setCourseItemPageModule(value){
          courseItemPageModuleIndex = parseInt(value, 10);
        }
        // The app's own picker for the module (instead of the phone's dropdown)
        function openCourseModulePicker(){
          const c = courseForEditorPages(courseItemPageCourseId); if (!c) return;
          closeCourseAddSheet();
          const dim = document.createElement('div'); dim.className = 'cc-sheet-dim'; dim.id = 'cc-sheet-dim'; dim.onclick = closeCourseAddSheet;
          const sh = document.createElement('div'); sh.className = 'cc-sheet cx-opt-sheet'; sh.id = 'cc-sheet'; sh.setAttribute('role', 'dialog');
          sh.innerHTML = '<div class="grab"></div><h3>Choose a module</h3>' + (c.modules || []).map((m, mi) =>
            '<button type="button" class="it cx-pick-row' + (mi === courseItemPageModuleIndex ? ' on' : '') + '" onclick="pickCourseItemPageModule(' + mi + ')"><span class="n">' + (mi + 1) + '</span><span class="t">' + escapeHtml(m.title || 'Module ' + (mi + 1)) + '</span>' +
            (mi === courseItemPageModuleIndex ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1e90ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>' : '') + '</button>').join('');
          document.body.appendChild(dim); document.body.appendChild(sh);
        }
        function pickCourseItemPageModule(mi){
          courseItemPageModuleIndex = mi;
          closeCourseAddSheet();
          const ov = document.getElementById('overlay'); if (ov) { const sc = ov.querySelector('.overflow-y-auto'); const y = sc ? sc.scrollTop : 0; ov.innerHTML = courseAddItemPageHTML(); const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = y; }
        }

        function handleCourseItemPageMediaSelected(e){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const d = courseItemPageDraft;
          if (!d) return;
          d.mediaType = d.type === 'video' ? 'video' : 'image';
          d.mediaFileName = file.name;
          d.mediaUrl = URL.createObjectURL(file);
          d.mediaUploading = true;
          rerenderCourseItemPage();
          const itemId = 'item' + Date.now() + Math.random().toString(36).slice(2,6);
          uploadCourseItemMediaToStorage(file, itemId).then(remoteUrl => {
            if (courseItemPageDraft !== d) return;
            if (remoteUrl) {
              d.mediaUrl = remoteUrl;
            } else {
              openAppAlertModal("This file uploaded to your device but couldn't reach shared storage, so it will only play for you and will look broken to students. Ask whoever set up the app's backend to create the \"course-media\" storage bucket, then re-upload this file.");
            }
            d.mediaUploading = false;
            rerenderCourseItemPage();
          });
        }

        function removeCourseItemPageMedia(){
          const d = courseItemPageDraft;
          if (!d) return;
          d.mediaUrl = null;
          d.mediaType = null;
          d.mediaFileName = null;
          d.mediaUploading = false;
          rerenderCourseItemPage();
        }

        // ===================== Quiz import from a file, question bank, project brief import =====================
        // Which questions a student gets. With a question bank (randomCount), each student gets their own fixed
        // random mix, seeded by their id and the quiz id so it stays the same every time they open it.
        function courseQuizQIdx(item, uid){
          const n = (item.questions || []).length;
          const all = Array.from({ length: n }, (_, i) => i);
          const k = parseInt(item.randomCount, 10) || 0;
          if (!k || k >= n) return all;
          let h = 2166136261; const seed = String(uid || currentUserId || 'guest') + '|' + item.id;
          for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
          const rnd = () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
          for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
          return all.slice(0, k).sort((a, b) => a - b);
        }

        // ---- reading a file into plain text ----
        function courseLoadLib(globalName, src){
          return new Promise((res, rej) => {
            if (window[globalName]) return res(window[globalName]);
            let waited = 0;
            const poll = setInterval(() => { waited += 150; if (window[globalName]) { clearInterval(poll); res(window[globalName]); } else if (waited > 4000) { clearInterval(poll); load(); } }, 150);
            function load(){
              const s = document.createElement('script'); s.src = src;
              s.onload = () => { if (globalName === 'pdfjsLib' && window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; window[globalName] ? res(window[globalName]) : rej(new Error('load')); };
              s.onerror = () => rej(new Error('load')); document.head.appendChild(s);
            }
          });
        }
        async function courseFileToText(file){
          const name = (file.name || '').toLowerCase();
          if (/\.docx$/.test(name)) {
            const m = await courseLoadLib('mammoth', 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
            const r = await m.extractRawText({ arrayBuffer: await file.arrayBuffer() });
            return r.value || '';
          }
          if (/\.pdf$/.test(name)) {
            const p = await courseLoadLib('pdfjsLib', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
            const pdf = await p.getDocument({ data: await file.arrayBuffer() }).promise;
            let out = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const pg = await pdf.getPage(i); const tc = await pg.getTextContent();
              let line = '', lastY = null;
              tc.items.forEach(t => { const y = t.transform ? Math.round(t.transform[5]) : null; if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) { out += line.trim() + '\n'; line = ''; } line += t.str + (t.hasEOL ? '\n' : ' '); lastY = y; });
              out += line.trim() + '\n\n';
            }
            return out;
          }
          if (/\.doc$/.test(name)) throw new Error('old-doc');
          return await file.text();
        }

        // ---- the free reader: numbered questions, lettered options, an "Answer:" line (or a * on the right option) ----
        function courseParseQuestions(text){
          const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\u00a0/g, ' ').trim()).filter(Boolean);
          const qs = []; let cur = null;
          const qRe = /^(?:q(?:uestion)?\s*)?(\d{1,3})\s*[\.\):\-]\s*(.+)$/i;
          const oRe = /^\(?([a-hA-H])[\.\)\]:\-]\s*(.+)$/;
          const aRe = /^(?:correct\s+)?(?:answer|ans|key)\s*[:\-=]?\s*\(?([a-hA-H])\)?(?:[\.\)\s].*)?$/i;
          const push = () => { if (cur && cur.text && cur.options.length >= 2) qs.push(cur); cur = null; };
          lines.forEach(l => {
            let m;
            if ((m = l.match(aRe)) && cur) { cur.correct = m[1].toUpperCase().charCodeAt(0) - 65; return; }
            if ((m = l.match(oRe)) && cur) {
              let t = m[2].trim(); let star = false;
              if (/\(correct\)\s*$|\*\s*$|✓\s*$|✔\s*$/i.test(t)) { star = true; t = t.replace(/\s*(\(correct\)|\*|✓|✔)\s*$/i, ''); }
              if (/^\*/.test(t)) { star = true; t = t.replace(/^\*\s*/, ''); }
              if (star) cur.correct = cur.options.length;
              cur.options.push(t); return;
            }
            if ((m = l.match(qRe))) { push(); cur = { text: m[2].trim(), options: [], correct: null }; return; }
            if (cur && !cur.options.length) cur.text += ' ' + l;   // question running onto the next line
          });
          push();
          qs.forEach(q => { if (q.correct !== null && (q.correct < 0 || q.correct >= q.options.length)) q.correct = null; });
          return qs;
        }

        // ---- the AI reader for files in any layout (counts as one upload into questions for the person posting) ----
        async function courseAiParseQuestions(text){
          const system = 'You turn a teacher\'s question file into multiple-choice quiz questions. Reply with JSON only, no other text: ' +
            '{"questions":[{"text":"question","options":["option",...],"correct":index or null}]}. Keep the wording. Use 2 to 6 options. ' +
            'correct is the 0-based index of the right option, or null if the file does not say. Skip anything that is not a question.';
          const raw = await callClaude(system, String(text).slice(0, 60000), 'materials');
          const js = String(raw || '').replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
          const start = js.indexOf('{'), end = js.lastIndexOf('}');
          const data = JSON.parse(js.slice(start, end + 1));
          return (data.questions || []).filter(q => q && q.text && Array.isArray(q.options) && q.options.length >= 2)
            .map(q => ({ text: String(q.text).trim(), options: q.options.map(o => String(o).trim()).slice(0, 6), correct: (Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length) ? q.correct : null }));
        }

        // ---- import flow on the quiz page ----
        let courseQuizImport = null;   // { fileName, items:[{ text, options, correct, sel }], busy, text }
        function pickCourseQuizImportFile(){ const el = document.getElementById('course-quiz-import-input'); if (el) { el.value = ''; el.click(); } }
        async function handleCourseQuizImportFile(e){
          const file = e.target.files && e.target.files[0]; if (!file) return;
          courseQuizImport = { fileName: file.name, items: [], busy: 'Reading your file...' };
          rerenderCourseItemPage();
          let text = '';
          try { text = await courseFileToText(file); }
          catch (err) {
            courseQuizImport = null; rerenderCourseItemPage();
            openAppAlertModal(err && err.message === 'old-doc' ? 'This is an old Word file (.doc). Open it in Word and save it as .docx, then upload it again.' : "We couldn't read that file. Try a Word (.docx), PDF or text file.");
            return;
          }
          const found = courseParseQuestions(text);
          const marked = found.filter(q => q.correct !== null).length;
          if (found.length && marked >= Math.ceil(found.length * 0.6)) { courseQuizImportShow(found); return; }
          // the file isn't in the simple layout: offer the AI reader
          courseQuizImport = { fileName: file.name, items: found.map(q => Object.assign(q, { sel: q.correct !== null })), text };
          courseQuizAskAi(found.length);
        }
        function courseQuizImportShow(found){
          courseQuizImport.items = found.map(q => Object.assign(q, { sel: q.correct !== null }));
          courseQuizImport.busy = null;
          if (!found.length) { courseQuizImport = null; rerenderCourseItemPage(); openAppAlertModal('No questions were found in that file.'); return; }
          rerenderCourseItemPage();
          const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0;
        }
        function courseQuizAskAi(n){
          closeCourseAddSheet();
          const dim = document.createElement('div'); dim.className = 'cc-sheet-dim'; dim.id = 'cc-sheet-dim'; dim.onclick = () => { closeCourseAddSheet(); courseQuizAiNo(); };
          const sh = document.createElement('div'); sh.className = 'cc-sheet cx-opt-sheet cqi-ask'; sh.id = 'cc-sheet';
          sh.innerHTML = '<div class="grab"></div><h3>Read this file with AI?</h3><p>' + (n ? 'Only ' + n + ' question' + (n === 1 ? '' : 's') + ' could be read with answers in the simple layout.' : "This file isn't in the simple layout, so the free reader couldn't find the questions.") +
            ' Festus can read it in any layout. This counts as one of your uploads into questions.</p>' +
            '<button type="button" class="go" onclick="closeCourseAddSheet();courseQuizAiYes()">Use AI</button><button type="button" class="no" onclick="closeCourseAddSheet();courseQuizAiNo()">' + (n ? 'Use the ' + n + ' found' : 'Cancel') + '</button>';
          document.body.appendChild(dim); document.body.appendChild(sh);
        }
        async function courseQuizAiYes(){
          if (!courseQuizImport) return;
          courseQuizImport.busy = 'Festus is reading your file...';
          rerenderCourseItemPage();
          try { courseQuizImportShow(await courseAiParseQuestions(courseQuizImport.text || '')); }
          catch (err) {
            const had = (courseQuizImport.items || []).length;
            courseQuizImport.busy = null;
            if (!had) courseQuizImport = null;
            rerenderCourseItemPage();
            if (!(err && err.lowTokens)) openAppAlertModal((err && err.message) || "Festus couldn't read that file. Please try again.");
          }
        }
        function courseQuizAiNo(){ if (!courseQuizImport) return; if (!(courseQuizImport.items || []).length) { courseQuizImport = null; rerenderCourseItemPage(); return; } courseQuizImportShow(courseQuizImport.items); }
        function cancelCourseQuizImport(){ courseQuizImport = null; rerenderCourseItemPage(); }
        function toggleCourseQuizImportItem(i){
          const it = courseQuizImport && courseQuizImport.items[i]; if (!it) return;
          if (it.correct === null) { pickCourseQuizImportAnswer(i); return; }
          it.sel = !it.sel; rerenderCourseItemPage();
        }
        function selectAllCourseQuizImport(){
          if (!courseQuizImport) return;
          const ok = courseQuizImport.items.filter(q => q.correct !== null);
          const allOn = ok.every(q => q.sel);
          ok.forEach(q => q.sel = !allOn); rerenderCourseItemPage();
        }
        function pickCourseQuizImportAnswer(i){
          const q = courseQuizImport && courseQuizImport.items[i]; if (!q) return;
          closeCourseAddSheet();
          const dim = document.createElement('div'); dim.className = 'cc-sheet-dim'; dim.id = 'cc-sheet-dim'; dim.onclick = closeCourseAddSheet;
          const sh = document.createElement('div'); sh.className = 'cc-sheet cx-opt-sheet'; sh.id = 'cc-sheet';
          sh.classList.add('cqi-ans'); sh.innerHTML = '<div class="grab"></div><h3>Which answer is right?</h3><p class="cqi-q">' + escapeHtml(q.text) + '</p>' +
            q.options.map((o, oi) => '<button type="button" class="it cx-pick-row' + (q.correct === oi ? ' on' : '') + '" onclick="setCourseQuizImportAnswer(' + i + ',' + oi + ')"><span class="n">' + String.fromCharCode(65 + oi) + '</span><span class="t">' + escapeHtml(o) + '</span></button>').join('');
          document.body.appendChild(dim); document.body.appendChild(sh);
        }
        function setCourseQuizImportAnswer(i, oi){ const q = courseQuizImport.items[i]; q.correct = oi; q.sel = true; closeCourseAddSheet(); rerenderCourseItemPage(); }
        function addCourseQuizImport(){
          if (!courseQuizImport) return;
          const picked = courseQuizImport.items.filter(q => q.sel && q.correct !== null);
          if (!picked.length) { openAppAlertModal('Tick at least one question to add.'); return; }
          const d = courseItemPageDraft;
          d.questions = d.questions.filter(q => (q.text || '').trim() || (q.options || []).some(o => (o || '').trim()));   // drop empty starter questions
          picked.forEach(q => d.questions.push({ text: q.text, options: q.options.slice(), correct: q.correct }));
          courseQuizImport = null;
          rerenderCourseItemPage();
        }
        function courseQuizImportHTML(){
          const st = courseQuizImport;
          const doc = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>';
          if (st.busy) return `<div class="cqi-file"><span class="ic">${doc}</span><span><b>${escapeHtml(st.fileName)}</b><small class="busy">${st.busy}</small></span></div><div class="cqi-spin"></div>`;
          const ok = st.items.filter(q => q.correct !== null), sel = st.items.filter(q => q.sel && q.correct !== null).length, miss = st.items.length - ok.length;
          const tick = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
          return `
            <div class="cqi-file"><span class="ic">${doc}</span><span><b>${escapeHtml(st.fileName)}</b><small>${st.items.length} question${st.items.length === 1 ? '' : 's'} found</small></span></div>
            <div class="cqi-sel"><span>${sel} selected</span><button type="button" onclick="selectAllCourseQuizImport()">${ok.length && ok.every(q => q.sel) ? 'Clear all' : 'Select all'}</button></div>
            ${st.items.filter(q => q.correct !== null).map(q => { const i = st.items.indexOf(q); return `<button type="button" class="cqi-row" onclick="toggleCourseQuizImportItem(${i})"><span class="cb ${q.sel ? 'on' : ''}">${q.sel ? tick : ''}</span><span class="tx"><b>${escapeHtml(q.text)}</b><small>Answer: ${escapeHtml(q.options[q.correct] || '')}</small></span></button>`; }).join('')}
            ${miss ? `<div class="cqi-warn"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg><span>${miss} question${miss === 1 ? ' has' : 's have'} no answer marked. Tap ${miss === 1 ? 'it' : 'them'} to pick the right answer, or leave ${miss === 1 ? 'it' : 'them'} out.</span></div>
              ${st.items.filter(q => q.correct === null).map(q => { const i = st.items.indexOf(q); return `<button type="button" class="cqi-row" onclick="pickCourseQuizImportAnswer(${i})"><span class="cb"></span><span class="tx"><b>${escapeHtml(q.text)}</b><small class="no">No answer marked</small></span></button>`; }).join('')}` : ''}
            <button type="button" class="cqi-cancel" onclick="cancelCourseQuizImport()">Cancel import</button>`;
        }
        function openCourseQuizFormatHelp(){
          openAppAlertModal('Number each question, put each option on its own line starting with A, B, C or D, and add an "Answer:" line after the options. For example:\n\n1. What is scarcity?\nA. Too much of everything\nB. Limited resources, unlimited wants\nC. Free goods\nAnswer: B\n\nFiles in any other layout can still be read with Festus.');
        }
        // question bank
        // Steppers change the number in place (the page never re-draws or jumps) and keep going while held down
        function stepCourseItemPagePass(delta){
          const d = courseItemPageDraft; d.passMark = Math.min(100, Math.max(10, coursePassMarkOf(d) + delta));
          const el = document.getElementById('cqi-pass-val'); if (el) el.textContent = d.passMark + '%';
        }
        function stepCourseItemPageRandom(delta){
          const d = courseItemPageDraft; d.randomCount = Math.min(Math.max(1, (d.randomCount || 1) + delta), Math.max(1, d.questions.length - 1));
          const el = document.getElementById('cqi-rand-val'); if (el) el.textContent = d.randomCount;
        }
        let courseHoldT = null;
        function courseHoldStep(e, fnName, delta){
          if (e && e.preventDefault) e.preventDefault();
          const btn = e.currentTarget; const fn = window[fnName]; if (!fn) return;
          clearTimeout(courseHoldT); fn(delta);
          let wait = 420, n = 0;
          const tick = () => { fn(delta); n++; wait = n > 6 ? 55 : 110; courseHoldT = setTimeout(tick, wait); };
          courseHoldT = setTimeout(tick, wait);
          const stop = () => { clearTimeout(courseHoldT); courseHoldT = null; ['pointerup','pointercancel','pointerleave'].forEach(t => btn.removeEventListener(t, stop)); };
          ['pointerup','pointercancel','pointerleave'].forEach(t => btn.addEventListener(t, stop));
          try { btn.setPointerCapture(e.pointerId); } catch(err){}
        }
        function setCourseItemPageRandom(on){
          const d = courseItemPageDraft; d.randomCount = on ? Math.min(10, Math.max(1, d.questions.length - 1)) : 0;
          const tg = document.querySelector('#overlay .cqi-tg'); if (tg) { tg.classList.toggle('on', !!on); tg.setAttribute('onclick', `setCourseItemPageRandom(${on ? 'false' : 'true'})`); }
          setTimeout(() => { if (courseItemPageDraft === d) rerenderCourseItemPage(); }, 480);   // after the switch finishes its bounce
        }
        let courseItemPageShowAllQs = false;
        function toggleCourseItemPageAllQs(){ courseItemPageShowAllQs = !courseItemPageShowAllQs; rerenderCourseItemPage(); }

        // ---- project / assignment / reading: fill the instructions from a file ----
        function pickCourseBriefFile(){ const el = document.getElementById('course-brief-input'); if (el) { el.value = ''; el.click(); } }
        async function handleCourseBriefFile(e){
          const file = e.target.files && e.target.files[0]; if (!file) return;
          try {
            const text = (await courseFileToText(file)).replace(/\n{3,}/g, '\n\n').trim();
            if (!text) { openAppAlertModal('That file has no text we can use.'); return; }
            const d = courseItemPageDraft;
            const go = () => { d.description = text; if (!d.title.trim()) d.title = file.name.replace(/\.[^.]+$/, ''); rerenderCourseItemPage(); };
            if ((d.description || '').trim()) openAppConfirmModal('Replace the instructions?', 'The text from ' + file.name + ' will replace what is written now.', 'Replace', go, 'doc');
            else go();
          } catch (err) {
            openAppAlertModal(err && err.message === 'old-doc' ? 'This is an old Word file (.doc). Open it in Word and save it as .docx, then upload it again.' : "We couldn't read that file. Try a Word (.docx), PDF or text file.");
          }
        }

        function addCourseItemPageQuestion(){
          courseItemPageDraft.questions.push({ text:'', options:['', '', '', ''], correct:0 });
          rerenderCourseItemPage();
        }

        function removeCourseItemPageQuestion(qi){
          courseItemPageDraft.questions.splice(qi, 1);
          rerenderCourseItemPage();
        }

        function updateCourseItemPageQuestionText(qi, value){
          courseItemPageDraft.questions[qi].text = value;
        }

        function updateCourseItemPageOption(qi, oi, value){
          courseItemPageDraft.questions[qi].options[oi] = value;
        }

        function setCourseItemPageCorrect(qi, oi){
          courseItemPageDraft.questions[qi].correct = oi;
          rerenderCourseItemPage();
        }

        function cancelCourseItemPage(){
          returnToCourseEngage(courseItemPageCourseId);
        }

        function deleteCourseItemPage(){
          if (courseItemPageOriginalItemIndex === null) return;
          openAppConfirmModal('Delete this item?', "This can't be undone.", 'Delete', function(){
            const c = courseForEditorPages(courseItemPageCourseId);
            if (!c) return;
            c.modules[courseItemPageOriginalModuleIndex].items.splice(courseItemPageOriginalItemIndex, 1);
            if (courseItemPageCourseId !== DRAFT_COURSE_ID) postCourseInsertRemote(c);
            returnToCourseEngage(courseItemPageCourseId);
          });
        }

        function confirmCourseItemPage(){
          const c = courseForEditorPages(courseItemPageCourseId);
          if (!c) return;
          const d = courseItemPageDraft;
          if (!d.title.trim()) { openAppAlertModal('Please add a title for this item.'); return; }
          if (d.mediaUploading) { openAppAlertModal('Still uploading the file -- give it a moment and try again.'); return; }
          const isQuiz = courseItemIsQuiz(d.type);
          if (isQuiz && !d.questions.length) { openAppAlertModal('Add at least one question to this quiz.'); return; }
          if (!isQuiz && countDescWords(d.description) < COURSE_DESC_MIN_WORDS) { openAppAlertModal('Please add a description of at least ' + COURSE_DESC_MIN_WORDS + ' words (currently ' + countDescWords(d.description) + ').'); return; }
          const targetModule = c.modules[courseItemPageModuleIndex];
          if (!targetModule) { openAppAlertModal('Pick a module for this item.'); return; }
          const item = {
            id: 'item' + Date.now() + Math.random().toString(36).slice(2,6),
            title: d.title.trim(),
            type: d.type,
            duration: d.duration.trim(),
            description: d.description.trim(),
            mediaUrl: (d.type === 'video' || d.type === 'image') ? (d.mediaUrl || null) : null,
            mediaType: (d.type === 'video' || d.type === 'image') ? d.mediaType : null,
            mediaFileName: (d.type === 'video' || d.type === 'image') ? (d.mediaFileName || null) : null,
          };
          if (isQuiz) {
            item.questions = d.questions.map(q => ({ text:q.text.trim(), options:q.options.map(o => o.trim()), correct:q.correct }));
            const rc = parseInt(d.randomCount, 10) || 0;
            if (rc && rc < item.questions.length) item.randomCount = rc;
            if (d.type === 'gradedQuiz') item.passMark = coursePassMarkOf(d);
          }
          if (courseItemPageOriginalItemIndex !== null) {
            const existing = c.modules[courseItemPageOriginalModuleIndex].items[courseItemPageOriginalItemIndex];
            item.id = existing.id;
            if (courseItemPageOriginalModuleIndex === courseItemPageModuleIndex) {
              targetModule.items[courseItemPageOriginalItemIndex] = item;
            } else {
              c.modules[courseItemPageOriginalModuleIndex].items.splice(courseItemPageOriginalItemIndex, 1);
              targetModule.items.push(item);
            }
          } else {
            targetModule.items.push(item);
          }
          if (courseItemPageCourseId !== DRAFT_COURSE_ID) postCourseInsertRemote(c);
          returnToCourseEngage(courseItemPageCourseId);
        }

        function courseItemPageQuestionHTML(q, qi){
          // Question card as in the concept: "1. question", then the options with a round tick for the right one
          return `
            <div class="cqe">
              <div class="cqe-top"><span class="num">${qi + 1}.</span>
                <textarea rows="1" class="bg-transparent" oninput="updateCourseItemPageQuestionText(${qi}, this.value);this.style.height='auto';this.style.height=this.scrollHeight+'px'" placeholder="Type the question">${escapeHtml(q.text)}</textarea>
                <button type="button" onclick="removeCourseItemPageQuestion(${qi})" class="x" aria-label="Remove question"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
              ${q.options.map((opt, oi) => `
                <div class="cqe-opt">
                  <button type="button" onclick="setCourseItemPageCorrect(${qi},${oi})" class="rd ${q.correct === oi ? 'ok' : ''}" aria-label="Mark as the right answer"></button>
                  <input type="text" class="bg-transparent" value="${escapeHtml(opt)}" oninput="updateCourseItemPageOption(${qi},${oi}, this.value)" placeholder="Option ${String.fromCharCode(65 + oi)}">
                </div>`).join('')}
              <div class="cqe-hint">${q.correct !== null && q.correct !== undefined && (q.options[q.correct] || '').trim() ? 'Right answer: ' + String.fromCharCode(65 + q.correct) : 'Tap the circle next to the right answer'}</div>
            </div>`;
        }

        // ---- Edit / add item page: three-dots menu ----
        let courseItemPageMenuOpen = false;
        function toggleCourseItemPageMenu(){ courseItemPageMenuOpen = !courseItemPageMenuOpen; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseAddItemPageHTML(); }
        function courseItemPageMenuHTML(d, isEditing){
          const close = 'courseItemPageMenuOpen=false;';
          const rows = [];
          if (d.type === 'video' || d.type === 'image') rows.push({ onclick: `${close}rerenderCourseItemPage();document.getElementById('course-item-page-media-input').click()`, icon: d.type === 'video' ? 'video' : 'image', label: (d.mediaUrl ? 'Replace ' : 'Upload ') + (d.type === 'video' ? 'video' : 'picture') });
          if (courseItemPageCourseId !== DRAFT_COURSE_ID) rows.push({ onclick: `${close}previewCourseFromItemPage()`, icon: 'eye', label: 'Preview as a student' });
          if (isEditing) rows.push({ onclick: `${close}rerenderCourseItemPage();deleteCourseItemPage()`, icon: 'trash', label: 'Delete this item', red: true });
          if (!rows.length) rows.push({ onclick: `${close}rerenderCourseItemPage();cancelCourseItemPage()`, icon: 'list', label: 'Back to course' });
          return courseOptionsSheetHTML(rows, courseItemTypeLabel(d.type) + ' options', 'toggleCourseItemPageMenu');
        }
        function rerenderCourseItemPage(){
          const ov = document.getElementById('overlay'); if (!ov) return;
          const sc = ov.querySelector('.overflow-y-auto'); const top = sc ? sc.scrollTop : 0;
          const hid = !!ov.querySelector('.cx-hdr-w.cx-hdr-hide');
          ov.innerHTML = courseAddItemPageHTML();
          const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top;
          if (hid) { const h = ov.querySelector('.cx-hdr-w'); if (h) h.classList.add('cx-hdr-hide'); }
        }
        function previewCourseFromItemPage(){
          const go = () => { courseItemPageMenuOpen = false; currentCourseId = courseItemPageCourseId; openCourseDetail(courseItemPageCourseId); setTimeout(startCoursePreview, 60); };
          openAppConfirmModal('Leave without saving?', 'Any changes you made on this page will be lost.', 'Leave', go);
        }

        function courseAddItemPageHTML(){
          const d = courseItemPageDraft;
          const c = courseForEditorPages(courseItemPageCourseId);
          if (!c || !d) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const isEditing = courseItemPageOriginalItemIndex !== null;
          const isQuiz = courseItemIsQuiz(d.type);
          const isMedia = d.type === 'video' || d.type === 'image';
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            <div class="ov-sticky-wrap cx-hdr-w cx-hdr-c">${menuOverlayHeader((isEditing ? 'Edit ' : 'Add ') + courseItemTypeLabel(d.type), courseItemPageMenuOpen, 'toggleCourseItemPageMenu', courseItemPageMenuHTML(d, isEditing), {backFn: 'cancelCourseItemPage', shortDashes: true, dotsMenuIcon: true, titleLeft: true, deskCrumb: courseDeskCrumb(courseItemPageCourseId, (isEditing ? 'Edit ' : 'Add ') + courseItemTypeLabel(d.type))})}</div>
            <div class="px-5 pb-8">
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Title</label>
                <input type="text" value="${escapeHtml(d.title)}" oninput="updateCourseItemPageField('title', this.value)" placeholder="Part title" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Type</label>
                <div class="pill-bleed flex gap-1.5 overflow-x-auto no-scrollbar">
                  ${courseItemTypes.map(t => `<button onclick="setCourseItemPageType('${t.key}')" class="flex-shrink-0 px-3.5 py-2 rounded-full text-xs font-bold ${d.type === t.key ? 'text-white' : 'bg-gray-100 text-gray-500'}" style="${d.type === t.key ? `background:${NAVY};` : ''}">${t.label}</button>`).join('')}
                </div>
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Module</label>
                <button type="button" onclick="openCourseModulePicker()" class="cx-pick w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none border border-gray-200"><span>${escapeHtml((c.modules[courseItemPageModuleIndex] || {}).title || 'Module ' + (courseItemPageModuleIndex + 1))}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
              </div>
              ${isMedia ? `
                <input type="file" id="course-item-page-media-input" accept="${d.type === 'video' ? 'video/*' : 'image/*'}" class="hidden" onchange="handleCourseItemPageMediaSelected(event)">
                <div class="mb-4">
                ${d.mediaUrl ? `
                  <div class="relative rounded-2xl overflow-hidden bg-black" style="aspect-ratio:16/9;">
                    ${d.mediaType === 'image'
                      ? `<img alt="Post image" src="${d.mediaUrl}" class="w-full h-full object-cover">`
                      : `<video src="${d.mediaUrl}#t=1" data-thumb="1" class="w-full h-full object-cover" controls controlsList="nodownload noplaybackrate" playsinline preload="metadata"></video>`}
                    ${d.mediaUploading ? `<div class="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 text-white text-xs font-semibold"><span class="cx-btn-spin"></span>Uploading...</div>` : ''}
                    <button onclick="removeCourseItemPageMedia()" class="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">${IconBold('close','w-4 h-4')}</button>
                  </div>` : `
                  <button onclick="document.getElementById('course-item-page-media-input').click()" class="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-semibold text-sm border border-dashed border-gray-300 text-gray-500">
                    ${Icon('camera','w-4 h-4')} Upload ${d.type === 'video' ? 'a video' : 'a picture'}
                  </button>`}
                </div>` : ''}
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">${courseItemIsQuiz(d.type) ? 'Time limit' : 'Duration'} <span class="normal-case font-medium text-gray-400">(optional)</span></label>
                <input type="text" value="${escapeHtml(d.duration)}" oninput="updateCourseItemPageField('duration', this.value)" placeholder="${courseItemIsQuiz(d.type) ? 'e.g. 10 min' : 'e.g. 5 min'}" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">${courseItemIsQuiz(d.type) ? '<div class="cqi-tl-note">Students get this long once they start the quiz. When time runs out it is handed in by itself. Leave it empty for no time limit.</div>' : ''}
              </div>
              ${!isQuiz && ['project', 'assignment', 'reading'].includes(d.type) ? `
                <input type="file" id="course-brief-input" accept=".docx,.pdf,.txt,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,text/plain" class="hidden" onchange="handleCourseBriefFile(event)">
                <div class="cqi-imp" style="margin-bottom:18px;"><div class="row"><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg></span><span><b>Import the ${d.type === 'reading' ? 'reading' : 'brief'}</b><small>Upload a Word, PDF or text file and its text fills in the ${d.type === 'reading' ? 'reading' : 'instructions'}. You can still edit it.</small></span></div>
                  <button type="button" class="cqi-up" onclick="pickCourseBriefFile()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>Upload a file</button></div>` : ''}
              ${!isQuiz ? `
                <div class="mb-5">
                  <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">${d.type === 'reading' ? 'Reading content' : isMedia ? 'Description' : 'Content / instructions'} <span style="color:#ef4444;">*</span></label>
                  ${richTextToolbarHTML('formatCourseItemDesc', { simple: true })}
                  <textarea id="course-item-page-desc" oninput="updateCourseItemPageField('description', this.value)" placeholder="${d.type === 'reading' ? 'Paste or write the reading content here -- this is exactly what students will see' : 'Add details...'}" rows="${d.type === 'reading' ? 8 : 3}" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none resize-none">${escapeHtml(d.description)}</textarea>
                  ${descCounterHTML('course-item-page-desc-count', d.description)}
                </div>` : `
                <div class="mb-5">
                  <input type="file" id="course-quiz-import-input" accept=".docx,.pdf,.txt,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,text/plain" class="hidden" onchange="handleCourseQuizImportFile(event)">
                  <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2 block">Questions${d.questions.length > 1 ? ' ' + d.questions.length : ''}</label>
                  ${courseQuizImport ? courseQuizImportHTML() : `
                  <div class="cqi-imp"><div class="row"><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg></span><span><b>Import from a file</b><small>Upload a Word, PDF or text file of questions. Stittch reads them and makes the quiz for you.</small></span></div>
                    <button type="button" class="cqi-up" onclick="pickCourseQuizImportFile()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>Upload a file</button>
                    <button type="button" class="cqi-help" onclick="openCourseQuizFormatHelp()">How should my file look?</button></div>
                  ${d.questions.length >= 3 ? `<div class="cqi-bank"><div class="row"><span><b>Pick questions at random</b><small>Each student gets a different mix from your ${d.questions.length} questions.</small></span><button type="button" class="cqi-tg ${d.randomCount ? 'on' : ''}" onclick="setCourseItemPageRandom(${d.randomCount ? 'false' : 'true'})" aria-label="Pick questions at random"></button></div>
                    ${d.randomCount ? `<div class="stp"><button type="button" onpointerdown="courseHoldStep(event,'stepCourseItemPageRandom',-1)" oncontextmenu="return false">−</button><b id="cqi-rand-val">${Math.min(d.randomCount, d.questions.length - 1)}</b><button type="button" onpointerdown="courseHoldStep(event,'stepCourseItemPageRandom',1)" oncontextmenu="return false">+</button><small>questions per student</small></div>` : ''}</div>` : ''}
                  ${d.type === 'gradedQuiz' ? `<div class="cqi-bank"><div class="row"><span><b>Pass mark</b><small>Students must score at least this much before they can go on to the next part.</small></span></div>
                    <div class="stp"><button type="button" onpointerdown="courseHoldStep(event,'stepCourseItemPagePass',-5)" oncontextmenu="return false">−</button><b id="cqi-pass-val">${coursePassMarkOf(d)}%</b><button type="button" onpointerdown="courseHoldStep(event,'stepCourseItemPagePass',5)" oncontextmenu="return false">+</button><small>to pass</small></div></div>` : ''}
                  <div class="cqi-or"><i></i>${d.questions.length ? 'YOUR QUESTIONS' : 'OR WRITE THEM HERE'}<i></i></div>
                  ${(d.questions.length > 8 && !courseItemPageShowAllQs ? d.questions.slice(0, 5) : d.questions).map((q, qi) => courseItemPageQuestionHTML(q, qi)).join('')}
                  ${d.questions.length > 8 ? `<button type="button" onclick="toggleCourseItemPageAllQs()" class="cqi-all">${courseItemPageShowAllQs ? 'Show fewer' : 'Show all ' + d.questions.length + ' questions'}</button>` : ''}`}
                  ${courseQuizImport ? '' : `<button onclick="addCourseItemPageQuestion()" class="w-full flex items-center justify-center gap-1.5 rounded-2xl py-2.5 font-semibold text-xs border border-dashed border-gray-300 text-gray-500">${Icon('plus','w-3.5 h-3.5')} Add Question</button>`}
                </div>`}

            </div>
            </div>
            ${isQuiz && courseQuizImport
              ? (courseQuizImport.busy ? courseEditorFooterHTML('Reading...', '') : (n => courseEditorFooterHTML(n ? 'Add ' + n + ' question' + (n === 1 ? '' : 's') : 'Tick questions to add', 'addCourseQuizImport()'))(courseQuizImport.items.filter(q => q.sel && q.correct !== null).length))
              : courseEditorFooterHTML(d.mediaUploading ? '<span class="cx-btn-spin"></span>Uploading...' : (isEditing ? 'Save Changes' : 'Add ' + courseItemTypeLabel(d.type)), d.mediaUploading ? '' : 'confirmCourseItemPage()')}`;
        }

        // Announce button: a sheet to write and post an update to everyone in the course
        function closeCourseAnnounceSheet(){ const e = document.getElementById('cx-ann'); if (e) e.remove(); }
        function openCourseAnnounceSheet(courseId){
          if (!canManageCourse(courseId)) return;
          closeCourseAnnounceSheet();
          const w = document.createElement('div'); w.id = 'cx-ann';
          w.innerHTML = '<div class="cc-sheet-dim" onclick="closeCourseAnnounceSheet()"></div><div class="cc-sheet cx-opt-sheet cx-ann-sheet" role="dialog"><div class="grab"></div><h3>Announce</h3>' +
            '<div style="font-size:13px;color:#6b7a90;margin:-4px 0 8px;">Everyone in the course sees this under Updates.</div>' +
            '<textarea id="cx-ann-text" maxlength="1000" placeholder="Share an update with your students..." oninput="courseAnnouncementDraft=this.value;document.getElementById(\'cx-ann-go\').disabled=!this.value.trim()"></textarea>' +
            '<button id="cx-ann-go" class="op-btn" disabled onclick="courseDetailTab=\'engage\';postCourseAnnouncement(\'' + courseId + '\');closeCourseAnnounceSheet();if(typeof showToast===\'function\')showToast(\'Announcement posted\')">Post</button></div>';
          document.body.appendChild(w);
          const t = document.getElementById('cx-ann-text'); if (t) { t.value = courseAnnouncementDraft || ''; document.getElementById('cx-ann-go').disabled = !t.value.trim(); setTimeout(() => t.focus(), 250); }
        }
        function postCourseAnnouncement(courseId){
          if (!canManageCourse(courseId)) return;
          const text = courseAnnouncementDraft.trim();
          if (!text) return;
          const c = allCourses.find(x => x.id === courseId);
          if (!c) return;
          if (!c.announcements) c.announcements = [];
          c.announcements.push({ id: 'cann' + Date.now() + Math.random().toString(36).slice(2,6), text, timestamp: Date.now() });
          courseAnnouncementDraft = '';
          postCourseInsertRemote(c);
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseDetailHTML();
        }

        function deleteCourseAnnouncement(courseId, index){
          if (!canManageCourse(courseId)) return;
          const c = allCourses.find(x => x.id === courseId);
          if (!c || !c.announcements) return;
          c.announcements.splice(index, 1);
          postCourseInsertRemote(c);
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseDetailHTML();
        }

        // ---- Course item detail + quiz taking ----
        function courseItemCardHTML(course, item){
          const isBigMedia = (item.mediaType === 'image' || item.mediaType === 'video') && item.mediaUrl;
          if (!isBigMedia) return `<div style="margin-bottom:8px;">${cxLessonRow(course, item, { plain: true })}</div>`;
          const done = isCourseItemComplete(item);
          const meta = [courseItemTypeLabel(item.type), item.duration].filter(Boolean).map(escapeHtml).join(', ');
          return `
            <div onclick="openCourseItemDetail('${course.id}','${item.id}')" style="cursor:pointer;margin-bottom:14px;">
              <div class="relative w-full bg-black overflow-hidden" style="aspect-ratio:16/9;border-radius:24px;">
                ${item.mediaType === 'image'
                  ? `<img src="${item.mediaUrl}" class="w-full h-full object-cover" alt="">`
                  : `<video src="${item.mediaUrl}#t=1" class="w-full h-full object-cover" muted playsinline preload="metadata"></video>`}
                ${item.mediaType === 'video' ? `<div class="absolute inset-0 flex items-center justify-center pointer-events-none"><div style="width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.94);color:#0F1F33;display:flex;align-items:center;justify-content:center;">${cxIcon('play', 20)}</div></div>` : ''}
                ${done ? `<span class="cx-done" style="position:absolute;top:10px;right:10px;">${cxIcon('check', 15, 2.8)}</span>` : ''}
              </div>
              <div style="padding:10px 4px 0;"><div style="font-weight:600;font-size:15px;color:var(--cx-fg);">${escapeHtml(item.title)}</div><div style="font-size:12.5px;color:var(--cx-mut);margin-top:2px;">${meta}</div>
              ${item.description ? `<div style="font-size:13.5px;line-height:1.55;color:var(--cx-sub);margin-top:6px;">${renderRichText(item.description)}</div>` : ''}</div>
            </div>`;
        }

        // Which module an item sits in (0 = the free first module). The final project counts as after the last module. -1 if not found.
        function courseItemModuleIdx(c, itemId){
          const mods = c.modules || [];
          for (let i = 0; i < mods.length; i++) if ((mods[i].items || []).some(it => it.id === itemId)) return i;
          if ((c.finalItems || []).some(it => it.id === itemId)) return mods.length;
          return -1;
        }
        function openCourseItemDetail(courseId, itemId){
          if (courseQuizLeaveGuard(function(){ openCourseItemDetail(courseId, itemId); })) return;
          const gc = allCourses.find(x => x.id === courseId);
          // Only the first module is the free preview. Anything after it (the next module, the final project) needs
          // enrolling, however the student got here: Next, "Up next", the lesson-done sheet or a module card.
          if (gc) {
            const mi = courseItemModuleIdx(gc, itemId);
            if (mi > 0 && !courseWiCanOpen(gc, mi)) { closeCourseLessonDone(); courseWiLocked(gc); return; }
          }
          const blk = gc && enrolledCourseIds.includes(courseId) ? courseItemBlocker(gc, itemId) : null;
          if (blk) {
            const isQ = blk.type === 'gradedQuiz';
            openAppConfirmModal(isQ ? 'Pass the quiz first' : 'Finish this part first',
              isQ ? `You need ${coursePassMarkOf(blk)}% on "${blk.title || 'the quiz'}" before you can go on.` : `Finish "${blk.title || 'the earlier part'}" before you go on to the next one.`,
              isQ ? 'Take the quiz' : 'Open it', () => openCourseItemDetail(courseId, blk.id));
            return;
          }
          courseItemMenuOpen = false; closeCourseLessonDone();
          currentCourseId = courseId;
          currentCourseItemId = itemId;
          openOverlay('courseItemDetail');
        }

        function findCourseItem(){
          const c = allCourses.find(x => x.id === currentCourseId);
          if (!c) return { course:null, item:null };
          for (const m of c.modules) {
            const it = m.items.find(i => i.id === currentCourseItemId);
            if (it) return { course:c, item:it };
          }
          const fit = (c.finalItems || []).find(i => i.id === currentCourseItemId);
          if (fit) return { course:c, item:fit };
          return { course:c, item:null };
        }

        function markCourseItemComplete(){
          const { item } = findCourseItem();
          const wasDone = !!(item && courseItemCompletions[item.id]);
          if (item && !courseItemCompletions[item.id]) courseItemCompletions[item.id] = Date.now();
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseItemDetailHTML();
          queueSaveUserState();
          syncMyCourseProgress(currentCourseId);
          if (item && !wasDone) showCourseLessonDone(allCourses.find(x => x.id === currentCourseId), item);
        }

        function selectQuizAnswer(qIndex, optIndex){
          if (courseQuizSubmitted[currentCourseItemId]) return;
          { const { course: qc, item: qi } = findCourseItem(); if (qi && courseQuizTimed(qc, qi)) { const end = courseQuizDeadline(qi.id); if (!end || Date.now() >= end) return; } }
          if (!courseQuizAnswers[currentCourseItemId]) courseQuizAnswers[currentCourseItemId] = [];
          courseQuizAnswers[currentCourseItemId][qIndex] = optIndex;
          // Mark the pick in place, so the page doesn't redraw or move
          const btns = document.querySelectorAll(`#overlay [data-cq="${qIndex}"]`);
          if (btns.length) btns.forEach(b => { const on = +b.dataset.opt === optIndex; b.classList.toggle('cq-on', on); b.classList.toggle('border-gray-200', !on); });
          else { const ov = document.getElementById('overlay'); const sc = ov && ov.querySelector('.overflow-y-auto'); const top = sc ? sc.scrollTop : 0; if (ov) { ov.innerHTML = courseItemDetailHTML(); const s2 = ov.querySelector('.overflow-y-auto'); if (s2) s2.scrollTop = top; } }
          queueSaveUserState();
        }

        function submitCourseQuiz(quiet){
          try { localStorage.removeItem(courseQuizClockKey(currentCourseItemId)); } catch(e){}
          courseQuizSubmitted[currentCourseItemId] = true;
          const { item } = findCourseItem();
          const wasDone = !!(item && courseItemCompletions[item.id]);
          const passed = courseQuizPassed(item);
          if (item && passed && !courseItemCompletions[item.id]) courseItemCompletions[item.id] = Date.now();
          if (item && !passed) { pauseAllOverlayMedia(); const ov0 = document.getElementById('overlay'); if (ov0) ov0.innerHTML = courseItemDetailHTML(); queueSaveUserState(); return; }
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseItemDetailHTML();
          queueSaveUserState();
          syncMyCourseProgress(currentCourseId);
          if (item && !wasDone && !quiet) setTimeout(() => showCourseLessonDone(allCourses.find(x => x.id === currentCourseId), item), 900);
        }

        // ---- Quiz time limit: the Duration of a quiz is enforced. The clock starts when the student taps Start,
        // keeps running if they leave the page, and the quiz is handed in by itself when time runs out. ----
        function courseQuizSeconds(it){ return courseItemIsQuiz(it && it.type) ? courseItemMinutes(it) * 60 : 0; }
        function courseQuizClockKey(itemId){ return 'stx-qclock-' + (currentUserId || 'guest') + '-' + itemId; }
        function courseQuizDeadline(itemId){ try { const v = parseInt(localStorage.getItem(courseQuizClockKey(itemId)), 10); return v > 0 ? v : 0; } catch(e){ return 0; } }
        function courseQuizTimed(c, it){ return !!(courseQuizSeconds(it) && courseIsStudentView(c) && !courseQuizSubmitted[it.id]); }
        // Quiz loading screen: the same stack of question cards as the practice exam loader. Shows briefly over
        // everything, then runs the start (so the clock only begins once the quiz is on screen) and fades away.
        function stitchQuizLoading(label, run, ms){
          if (document.getElementById('quiz-loading-cover')) return;
          const d = document.createElement('div');
          d.id = 'quiz-loading-cover'; d.className = 'exam-plain-cover qc-cover'; d.setAttribute('role', 'status'); d.setAttribute('aria-busy', 'true');
          d.innerHTML = '<div class="qc-stack" aria-hidden="true">' + [1, 2, 3].map(n => '<div class="qc-card qc-c' + n + '"><i></i><i></i><i></i><i></i></div>').join('') + '</div><div class="hg-label">' + (label || 'Loading quiz') + '</div>';
          document.body.appendChild(d);
          setTimeout(() => {
            try { run(); } catch (e) { console.error(e); }
            d.classList.add('qc-out');
            setTimeout(() => d.remove(), 260);
          }, ms || 1100);
        }
        window.stitchQuizLoading = stitchQuizLoading;
        function startCourseQuiz(){
          const { course, item } = findCourseItem(); if (!item) return;
          stitchQuizLoading('Loading quiz', () => {
            try { localStorage.setItem(courseQuizClockKey(item.id), String(Date.now() + courseQuizSeconds(item) * 1000)); } catch(e){}
            const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseItemDetailHTML();
            courseQuizClockRun();
          });
        }
        let courseQuizClockIv = null;
        function courseQuizClockRun(){
          if (courseQuizClockIv) return;
          courseQuizClockIv = setInterval(() => {
            const el = document.getElementById('cxq-timer');
            if (!el) { clearInterval(courseQuizClockIv); courseQuizClockIv = null; return; }
            const left = Math.max(0, Math.ceil((parseInt(el.dataset.end, 10) - Date.now()) / 1000));
            const t = el.querySelector('b'); if (t) t.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
            el.classList.toggle('low', left <= 60);
            if (left <= 0 && el.dataset.item === currentCourseItemId && !courseQuizSubmitted[currentCourseItemId]) {
              clearInterval(courseQuizClockIv); courseQuizClockIv = null;
              submitCourseQuiz();
              openAppAlertModal("Time's up. Your quiz was handed in with the answers you had picked.");
            }
          }, 500);
        }

        function courseRetakeFromCert(cid, itemId){
          delete courseQuizSubmitted[itemId]; delete courseQuizAnswers[itemId];
          try { localStorage.removeItem(courseQuizClockKey(itemId)); } catch(e){}
          queueSaveUserState(); openCourseItemDetail(cid, itemId);
        }

        // One card for quiz starts, results and grades (the Festus card shape): title and detail on the left,
        // a big number or icon on the right, a row of three cells, and an optional full-width action row.
        function cxqCardHTML(o){
          const cell = c => c.act ? c.act : `<div class="cell"><b>${c[0]}</b><span>${c[1]}</span></div>`;
          return `<div class="cxq-card">
            <div class="top"><span class="tx"><b>${o.title}</b>${o.sub ? `<small>${o.sub}</small>` : ''}</span>${o.right ? `<span class="pc ${o.rightCls || ''}">${o.right}</span>` : ''}</div>
            ${o.cells && o.cells.length ? `<div class="row">${o.cells.map(cell).join('')}</div>` : ''}
            ${o.act ? `<div class="row1">${o.act}</div>` : ''}
            ${o.note ? `<div class="nt">${o.note}</div>` : ''}
          </div>`;
        }

        // Try a failed graded quiz again (a fresh start; with a question bank the student keeps the same questions)
        function retryCourseQuiz(){
          try { localStorage.removeItem(courseQuizClockKey(currentCourseItemId)); } catch(e){}
          delete courseQuizSubmitted[currentCourseItemId];
          delete courseQuizAnswers[currentCourseItemId];
          const ov = document.getElementById('overlay');
          if (ov) { ov.innerHTML = courseItemDetailHTML(); const sc = ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = 0; }
          queueSaveUserState();
        }

        // ---- Lesson page: three-dots menu ----
        let courseItemMenuOpen = false;
        function toggleCourseItemMenu(){ courseItemMenuOpen = !courseItemMenuOpen; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseItemDetailHTML(); }
        function courseQuizInProgress(){
          const { course, item } = findCourseItem();
          if (!course || !item || !courseItemIsQuiz(item.type) || courseQuizSubmitted[item.id]) return false;
          if (typeof courseIsStudentView === 'function' && !courseIsStudentView(course)) return false;
          const a = courseQuizAnswers[item.id] || [];
          return courseQuizDeadline(item.id) > 0 || a.some(x => x !== undefined && x !== null);
        }
        // ---- Quiz lock: once a quiz has been started, the student stays on it. Any way out (back arrow, breadcrumbs,
        // the nav, opening another page, the browser's back button, closing the tab) ends the quiz and hands it in. ----
        // Which quiz (if any) is running on screen right now: 'course' or ''.
        function quizLockKind(){
          try {
            const ov = document.getElementById('overlay');
            if (!ov || ov.classList.contains('hidden')) return '';
            if (currentOverlayKind === 'courseItemDetail') return courseQuizInProgress() ? 'course' : '';
          } catch (e) {}
          return '';
        }
        function courseQuizLocked(){ return !!quizLockKind(); }
        function courseQuizQuitKey(itemId){ return 'stx-qquit-' + (currentUserId || 'guest') + '-' + itemId; }
        // Hands in whatever quiz is running, with the answers picked so far
        function endLockedQuiz(kind){
          kind = kind || quizLockKind();
          if (kind === 'course') submitCourseQuiz(true);
        }
        // Returns true when the quiz is running and the move was held back; `proceed` runs only if the student confirms.
        function courseQuizLeaveGuard(proceed, fromPopState){
          const kind = quizLockKind();
          if (!kind) return false;
          if (fromPopState) { try { history.pushState(history.state, ''); } catch (e) {} }
          const m = document.getElementById('appConfirmModal');
          if (m && !m.classList.contains('hidden')) return true;   // already asking
          openAppConfirmModal('End the quiz?', 'You can’t leave a quiz that has started. If you leave now, it ends and your answers so far are handed in and scored.', 'End quiz', function(){
            courseItemMenuOpen = false;
            endLockedQuiz(kind);
            if (typeof proceed === 'function') proceed();
          }, null, 'Keep going');
          return true;
        }
        // Closing the tab or the app also ends it: the clock is stopped on the spot, so the quiz is handed in the next time it opens.
        window.addEventListener('beforeunload', function(e){
          if (quizLockKind()) { e.preventDefault(); e.returnValue = ''; return ''; }
        });
        window.addEventListener('pagehide', function(ev){
          try {
            if (ev && ev.persisted) return;
            const kind = quizLockKind(); if (!kind) return;
            const id = currentCourseItemId; localStorage.setItem(courseQuizQuitKey(id), '1'); localStorage.setItem(courseQuizClockKey(id), String(Date.now() - 1000));
          } catch (e) {}
        });
        // Switching to another browser tab or app: after 4 seconds away the quiz ends and is handed in.
        (function(){
          const AWAY_MS = 4000; let awayAt = 0, awayTimer = null, awayMsg = false;
          function endForAway(){
            const kind = quizLockKind(); if (!kind) return;
            awayMsg = true; endLockedQuiz(kind);
          }
          function tellAway(){
            if (!awayMsg) return; awayMsg = false;
            try { openAppAlertModal('Your quiz ended because you left the page for more than 4 seconds. It was handed in with the answers you had picked.'); } catch (e) {}
          }
          document.addEventListener('visibilitychange', function(){
            if (document.visibilityState === 'hidden') {
              awayAt = Date.now(); clearTimeout(awayTimer);
              if (quizLockKind()) awayTimer = setTimeout(function(){ if (document.visibilityState === 'hidden') endForAway(); }, AWAY_MS);
            } else {
              clearTimeout(awayTimer);
              if (awayAt && Date.now() - awayAt > AWAY_MS && quizLockKind()) endForAway();
              awayAt = 0; tellAway();
            }
          });
        })();
        function courseItemGoBack(){
          courseItemMenuOpen = false;
          if (courseQuizLeaveGuard(function(){ openCourseDetail(currentCourseId); })) return;
          openCourseDetail(currentCourseId);
        }
        function courseItemWhere(c, itemId){
          for (let mi = 0; mi < (c.modules || []).length; mi++) { const ii = (c.modules[mi].items || []).findIndex(x => x.id === itemId); if (ii > -1) return [mi, ii]; }
          return null;
        }
        function courseItemMenuHTML(c, it){
          const w = courseItemWhere(c, it.id);
          const close = 'courseItemMenuOpen=false;';
          if (canManageCourse(c) && !coursePreviewAsStudent) {
            const rows = [];
            if (w) rows.push({ onclick: `${close}openEngageItem('${c.id}',${w[0]},${w[1]})`, icon: 'edit', label: 'Edit ' + (it.type === 'video' ? 'lesson' : 'item') });
            if (w && (it.type === 'video' || it.type === 'image')) rows.push({ onclick: `${close}openEngageItem('${c.id}',${w[0]},${w[1]})`, icon: it.type === 'video' ? 'video' : 'image', label: it.type === 'video' ? 'Replace video' : 'Replace picture' });
            rows.push({ onclick: `${close}shareCourseLink('${c.id}')`, icon: 'share', label: 'Share lesson' });
            if (w) rows.push({ onclick: `${close}deleteCourseItemFromLesson('${c.id}',${w[0]},${w[1]})`, icon: 'trash', label: 'Delete ' + (it.type === 'video' ? 'lesson' : 'item'), red: true });
            return courseOptionsSheetHTML(rows, 'Lesson options', 'toggleCourseItemMenu');
          }
          return courseOptionsSheetHTML([
            { onclick: `${close}openCourseDetail('${c.id}')`, icon: 'list', label: 'All lessons' },
            { onclick: `${close}shareCourseLink('${c.id}')`, icon: 'share', label: 'Share lesson' },
            { onclick: `${close}openReportClass('course','${escapeForJsAttr(c.id)}','${escapeForJsAttr(c.title)}')`, icon: 'flag', label: 'Report a problem', red: true }
          ], 'Lesson options', 'toggleCourseItemMenu');
        }
        function deleteCourseItemFromLesson(cid, mi, ii){
          const c = allCourses.find(x => x.id === cid);
          if (!c || !canManageCourse(c)) return;
          const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseItemDetailHTML();
          openAppConfirmModal('Delete this item?', "This can't be undone.", 'Delete', function(){
            if (!c.modules[mi] || !c.modules[mi].items[ii]) return;
            c.modules[mi].items.splice(ii, 1);
            postCourseInsertRemote(c);
            openCourseDetail(cid);
          });
        }

        // ---- "Lesson complete" screen shown after a student finishes a lesson ----
        function showCourseLessonDone(c, it){
          closeCourseLessonDone();
          if (!c || !it || canManageCourse(c)) return;
          const S = courseStatsOf(c);
          const pct = S.items.length ? Math.round(S.done.length / S.items.length * 100) : 0;
          const next = courseNextItem(c);
          const q = courseQuizScoreOf(it);
          const left = S.items.length - S.done.length;
          const box = (v, l) => `<div><b>${escapeHtml(v)}</b><span>${l}</span></div>`;
          const el = document.createElement('div');
          el.id = 'cxs-done'; el.className = 'cxs-done';
          el.innerHTML = `
            <div class="cel">
              ${window.TUS ? TUS.party(pct === 100 ? 'yay' : q ? 'star' : 'party', pct === 100) : ''}<div class="medal"><svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#1e90ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg></div>
              <h2>${pct === 100 ? 'Course complete' : 'Lesson complete'}</h2>
              <p>${escapeHtml(it.title || 'This lesson')} is done.<br>${next && next.type === 'gradedQuiz' && pct !== 100 ? `Next is a quiz: ${escapeHtml(next.title || 'Quiz')}. You need ${coursePassMarkOf(next)}% to go on.` : pct === 100 ? 'You finished every lesson in this course.' : `You are ${pct}% through the course.`}</p>
              <div class="trio">${q ? box(q.right + '/' + q.total, 'Quiz score') : box(courseItemTypeLabel(it.type), 'Finished')}${box(courseMinutesLabel(courseItemMinutes(it)), 'Learned')}${box(String(left), left === 1 ? 'Lesson left' : 'Lessons left')}</div>
              <div class="pb"><div class="cxs-row" style="justify-content:space-between;"><b style="font-size:14px;">Course progress</b><span class="cxs-mut">${S.done.length} of ${S.items.length}, ${pct}%</span></div><div class="tr"><i style="width:${pct}%"></i></div></div>
            </div>
            <div class="acts">
              <button class="lnk" onclick="closeCourseLessonDone();openCourseDetail('${c.id}')">Back to course</button>
              ${pct === 100 ? `<button class="go" onclick="closeCourseLessonDone();openCourseCertificate('${c.id}')">See your certificate</button>`
                : next ? `<button class="go" onclick="closeCourseLessonDone();openCourseItemDetail('${c.id}','${next.id}')">${courseItemIsQuiz(next.type) ? 'Take the quiz' : 'Next: ' + escapeHtml(next.title || 'next lesson')}</button>` : ''}
            </div>`;
          document.body.appendChild(el);
          try { if (window.haptic) window.haptic('success'); } catch (e) {}
        }
        function closeCourseLessonDone(){ const el = document.getElementById('cxs-done'); if (el) el.remove(); }


        // ===== Course and Space quizzes: one question at a time, the same screen as Practice tests =====
        // o: { key, title, backFn, timerHTML, total, idx, isAnswered(i), isMarked(i), q, sel, pick(oi), jump(i), mark, prev, next, warn }
        window.__cqTimerHidden = window.__cqTimerHidden || false;
        function cqToggleTimer(){
          window.__cqTimerHidden = !window.__cqTimerHidden;
          if (typeof tqApplyHidden === 'function') tqApplyHidden('cq-timer-toggle', window.__cqTimerHidden);
        }
        function cqTimerHTML(id, end, dataAttr){
          if (!end) return `<div class="ar-hdr-timer"><span class="ar-chip on">One try</span></div>`;
          const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
          return tqPillHTML({ id, attrs: `data-end="${end}" ${dataAttr}`, inner: `<b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b>`, hidden: !!window.__cqTimerHidden, low: left <= 60, toggle: 'cqToggleTimer()', toggleId: 'cq-timer-toggle' });
        }
        function cqTakeHTML(o){
          const total = o.total, i = o.idx, q = o.q;
          let answered = 0, marked = 0;
          for (let k = 0; k < total; k++) { if (o.isAnswered(k)) answered++; if (o.isMarked(k)) marked++; }
          const state = k => k === i ? 'cur' : o.isMarked(k) ? 'mark' : o.isAnswered(k) ? 'ans' : '';
          const nums = Array.from({ length: total }, (_, k) => `<button class="ar-n ${state(k)}" onclick="${o.jump(k)}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('');
          const legend = (c, t) => `<span class="inline-flex items-center gap-1.5 text-xs" style="color:var(--sub);font-weight:600;"><i style="width:10px;height:10px;border-radius:3px;background:${c};display:inline-block"></i>${t}</span>`;
          const opts = (q.options || []).map((opt, oi) => `<button onclick="${o.pick(oi)}" class="ar-opt ${o.sel === oi ? 'on' : ''}"><span class="l">${String.fromCharCode(65 + oi)}</span><span class="text-base cq-opt-t">${escapeHtml(opt)}</span></button>`).join('');
          const isMk = o.isMarked(i);
          return `
            <div class="ar-root ar-page cq-take" id="exam-scroll-container"><div class="ar-in">
              ${(typeof wsHeader === 'function') ? wsHeader(o.title, '', o.backFn, '', o.timerHTML) : `<div class="ar-top"><div class="flex items-center gap-3 min-w-0"><button onclick="${o.backFn}" class="ws-circ ws-back" aria-label="Back">${IconBold('back','w-5 h-5')}</button><div class="ar-title">${escapeHtml(o.title)}</div></div>${o.timerHTML}</div>`}
              <div class="ar-strip">${nums}</div>
              <div class="ar-take">
                <div class="ar-card ar-fade" key="${i}">
                  <div class="flex items-center justify-between gap-2 mb-3">
                    <span class="ar-h" style="margin:0;color:var(--pri);">Question ${i + 1} of ${total}</span>
                    <button onclick="${o.mark}" aria-label="${isMk ? 'Unmark for review' : 'Mark for review'}" class="ar-chip ${isMk ? 'on' : ''}" style="padding:.45rem .6rem;line-height:0;${isMk ? 'color:#dc2626;border-color:#dc2626;background:rgba(220,38,38,.08);' : ''}">${Icon('bookmark','w-4 h-4 inline-block')}</button>
                  </div>
                  <div class="ar-bar mb-4"><i style="width:${Math.round((i + 1) / total * 100)}%;background:linear-gradient(#1e90ff,#1e90ff)"></i></div>
                  <div class="text-lg font-semibold leading-snug mb-5 cq-q" style="--ql:${String(q.text || '').length}">${escapeHtml(q.text || '')}</div>
                  ${opts}
                  ${o.warn ? `<div class="text-xs mt-1" style="color:#b91c1c;font-weight:600;">${Icon('alertTriangle','w-3.5 h-3.5 inline-block mr-1 -mt-0.5')}${o.warn}</div>` : ''}
                  <div class="ar-cardnav">
                    <button onclick="${o.prev}" class="ar-btn ${i === 0 ? 'opacity-40 pointer-events-none' : ''}">Back</button>
                    <button onclick="${o.next}" class="ar-btn p">${i === total - 1 ? 'Submit quiz' : 'Next'}</button>
                  </div>
                </div>
                <aside class="ar-side ar-card">
                  <div class="ar-h">Quiz progress</div>
                  <div class="flex items-center justify-between text-sm mb-1"><b>${answered}/${total}</b><span style="color:var(--sub)">answered</span></div>
                  <div class="ar-bar mb-4"><i style="width:${Math.round(answered / total * 100)}%;background:var(--ok)"></i></div>
                  <div class="ar-pal mb-4">${nums}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px 14px;margin-bottom:12px;">${legend('#1e90ff','Current')}${legend('#16a34a','Answered')}${legend('#dc2626','Marked')}${legend('rgba(148,163,184,.5)','Not attempted')}</div>
                  <div class="text-xs" style="color:var(--sub)">${marked} marked for review, ${total - answered} unanswered</div>
                </aside>
              </div>
            </div></div>
            <div class="ar-root ar-foot cq-foot"><div class="ar-foot-in">
              ${flowBarHTML({ id: 'cq-foot-' + o.key, step: i + 1, total, counter: (i + 1) + ' / ' + total, backFn: o.prev, goFn: o.next, goLabel: 'Next', lastLabel: 'Submit quiz' })}
            </div></div>`;
        }
        // Redraws the quiz screen without losing the place: the question-number strip and the page keep their
        // scroll position, and for a pick or a mark ("still") the fade-in is skipped so the page doesn't blink.
        function cqRerender(html, still){
          const ov = document.getElementById('overlay'); if (!ov) return;
          if (!document.getElementById('cq-still-css')) {
            const st = document.createElement('style'); st.id = 'cq-still-css';
            st.textContent = '.cq-still, .cq-still *{animation:none !important;}';
            document.head.appendChild(st);
          }
          const oldStrip = ov.querySelector('.ar-strip'), oldBox = ov.querySelector('#exam-scroll-container');
          const sl = oldStrip ? oldStrip.scrollLeft : 0, bt = oldBox ? oldBox.scrollTop : 0, ot = ov.scrollTop;
          if (still) html = html.replace('ar-root ar-page cq-take', 'ar-root ar-page cq-take cq-still').replace('ar-root ar-foot cq-foot', 'ar-root ar-foot cq-foot cq-still');
          ov.innerHTML = html;
          const box = ov.querySelector('#exam-scroll-container'); if (box) box.scrollTop = bt;
          ov.scrollTop = ot;
          const strip = ov.querySelector('.ar-strip');
          if (strip) {
            strip.scrollLeft = sl;
            // If the current number is off-screen (jumped via Next/Back), bring it into view
            const cur = strip.querySelector('.ar-n.cur');
            if (cur) {
              const l = cur.offsetLeft - 20, r = cur.offsetLeft + cur.offsetWidth + 20;
              if (l < strip.scrollLeft) strip.scrollLeft = Math.max(0, l);
              else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth;
            }
          }
        }

        // ---- Course quiz state ----
        window.__cqIdx = window.__cqIdx || {}; window.__cqMark = window.__cqMark || {};
        function courseQuizTakeMode(course, item){
          if (!course || !item || !courseItemIsQuiz(item.type) || courseQuizSubmitted[item.id]) return false;
          if (!(item.questions || []).length) return false;
          if (typeof courseIsStudentView === 'function' && !courseIsStudentView(course)) return false;
          if (courseQuizTimed(course, item)) { const end = courseQuizDeadline(item.id); return !!end && Date.now() < end; }
          return true;
        }
        function courseQuizTakeHTML(course, item){
          const idxs = courseQuizQIdx(item), all = item.questions || [], total = idxs.length;
          let i = window.__cqIdx[item.id] || 0; if (i >= total) i = total - 1; if (i < 0) i = 0; window.__cqIdx[item.id] = i;
          const answers = courseQuizAnswers[item.id] || [];
          const marks = window.__cqMark[item.id] || {};
          const end = courseQuizTimed(course, item) ? courseQuizDeadline(item.id) : 0;
          if (end) setTimeout(courseQuizClockRun, 0);
          const qi = idxs[i];
          return cqTakeHTML({
            key: 'c', title: item.title, backFn: 'courseItemGoBack()',
            timerHTML: end ? cqTimerHTML('cxq-timer', end, `data-item="${item.id}"`) : `<div class="ar-hdr-timer"><span class="ar-chip on">${item.type === 'gradedQuiz' ? 'Graded' : 'Practice'}</span></div>`,
            total, idx: i, q: all[qi], sel: answers[qi],
            isAnswered: k => answers[idxs[k]] !== undefined && answers[idxs[k]] !== null,
            isMarked: k => !!marks[k],
            pick: oi => `cqCoursePick(${qi},${oi})`, jump: k => `cqCourseGo(${k})`, mark: 'cqCourseMark()',
            prev: `cqCourseGo(${i - 1})`, next: i === total - 1 ? 'cqCourseSubmit()' : `cqCourseGo(${i + 1})`,
            warn: 'Stay on this page. Leaving ends the quiz and hands in your answers.',
          });
        }
        function cqCourseRedraw(still){ cqRerender(courseItemDetailHTML(), still === true); }
        function cqCoursePick(qi, oi){
          if (courseQuizSubmitted[currentCourseItemId]) return;
          { const { course: qc, item: it } = findCourseItem(); if (it && courseQuizTimed(qc, it)) { const end = courseQuizDeadline(it.id); if (!end || Date.now() >= end) return; } }
          if (!courseQuizAnswers[currentCourseItemId]) courseQuizAnswers[currentCourseItemId] = [];
          courseQuizAnswers[currentCourseItemId][qi] = oi;
          queueSaveUserState();
          cqCourseRedraw(true);
        }
        function cqCourseGo(k){
          const { item } = findCourseItem(); if (!item) return;
          const n = courseQuizQIdx(item).length; if (k < 0 || k >= n) return;
          window.__cqIdx[item.id] = k; cqCourseRedraw();
        }
        function cqCourseMark(){
          const id = currentCourseItemId, i = window.__cqIdx[id] || 0;
          const m = window.__cqMark[id] = window.__cqMark[id] || {}; m[i] = !m[i]; cqCourseRedraw(true);
        }
        function cqCourseSubmit(){
          const { item } = findCourseItem(); if (!item) return;
          const idxs = courseQuizQIdx(item), a = courseQuizAnswers[item.id] || [];
          const left = idxs.filter(qi => a[qi] === undefined || a[qi] === null).length;
          const go = () => { delete window.__cqIdx[item.id]; submitCourseQuiz(); };
          openAppConfirmModal('Submit quiz?', left ? `You have ${left} unanswered question${left === 1 ? '' : 's'}. They will be marked wrong.` : 'Your answers will be handed in and scored.', 'Submit', go, null, 'Keep going');
        }
        window.cqToggleTimer = cqToggleTimer; window.cqCoursePick = cqCoursePick; window.cqCourseGo = cqCourseGo; window.cqCourseMark = cqCourseMark; window.cqCourseSubmit = cqCourseSubmit;

        // ---- Space quiz state ----


        // ===== Quiz results for course and space quizzes: Overview + Review answers, the same page as Practice =====
        // o: { key, title, backFn, redraw, card, extra, footer, reveal, qs:[{ text, options, correct, sel, marked }] }
        window.__qrTab = window.__qrTab || {}; window.__qrFilter = window.__qrFilter || {};
        function qrOutcome(q){ return (q.sel === undefined || q.sel === null || q.sel < 0) ? 'skip' : (q.sel === q.correct ? 'ok' : 'bad'); }
        function qrSetTab(key, t, redraw, scrollTo){
          window.__qrTab[key] = t;
          if (typeof window[redraw] === 'function') window[redraw]();
          const sc = document.getElementById('exam-scroll-container'); if (sc && scrollTo === undefined) sc.scrollTop = 0;
          if (scrollTo !== undefined) setTimeout(() => { const e = document.getElementById('qr-q-' + scrollTo); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
        }
        function qrSetFilter(key, f, redraw){ window.__qrFilter[key] = f; if (typeof window[redraw] === 'function') window[redraw](); }
        window.qrSetTab = qrSetTab; window.qrSetFilter = qrSetFilter;
        function qrResultHTML(o){
          const key = o.key, tab = window.__qrTab[key] || 'overview', qs = o.qs, total = qs.length;
          const c = { ok: 0, bad: 0, skip: 0 }; qs.forEach(q => c[qrOutcome(q)]++);
          const pct = total ? Math.round(c.ok / total * 100) : 0;
          const tabBtn = (k, l) => `<button onclick="qrSetTab('${key}','${k}','${o.redraw}')" class="filter-pill ar-tab ${tab === k ? 'on' : ''}">${l}</button>`;
          const stat = (typeof arStatGraph === 'function') ? arStatGraph : (l, b, p, col, t) => `<div class="mb-2"><b style="color:${col}">${l}: ${b}</b> <span style="color:var(--sub)">${t}</span></div>`;
          let body = '';
          if (tab === 'overview') {
            body = `
              ${o.tus && window.TUS ? `<div class="tus-res">${TUS.img(o.tus)}</div>` : ''}
              ${o.card}
              ${o.extra || ''}
              <div class="mb-5" style="margin-top:14px;">
                <div class="ar-h">How your answers broke down</div>
                <div class="ar-split" style="display:flex;height:6px;border-radius:99px;overflow:hidden;background:rgba(148,163,184,.2);margin-bottom:12px;" role="img" aria-label="Share of correct, incorrect and skipped questions">
                  ${[[c.ok,'#16a34a'],[c.bad,'#dc2626'],[c.skip,'#94a3b8']].map(a => a[0] ? `<div style="width:${a[0] / total * 100}%;background:${a[1]};"></div>` : '').join('')}
                </div>
                ${stat('Correct', c.ok, total ? c.ok / total * 100 : 0, '#16a34a', c.ok + ' of ' + total + ' question' + (total === 1 ? '' : 's') + ' answered right.')}
                ${stat('Incorrect', c.bad, total ? c.bad / total * 100 : 0, '#dc2626', c.bad ? c.bad + ' answered wrong. Open Review answers to see ' + (o.reveal ? 'why.' : 'which ones.') : 'No wrong answers. Nice.')}
                ${stat('Skipped', c.skip, total ? c.skip / total * 100 : 0, '#64748b', c.skip ? c.skip + ' left blank. A skipped question can never score, so try an answer next time.' : 'You attempted every question.')}
                ${stat('Accuracy', pct + '%', pct, '#1e90ff', 'You got ' + pct + '% of all questions right' + (total - c.skip > 0 && c.skip ? ' (' + Math.round(c.ok / (total - c.skip) * 100) + '% of the ones you answered).' : '.'))}
              </div>
              <div class="mb-5"><div class="ar-h">Question map</div>
                <div class="ar-pal">${qs.map((q, i) => { const oc = qrOutcome(q); return `<button class="ar-n" style="${oc === 'ok' ? 'background:#16a34a;color:#fff' : oc === 'bad' ? 'background:#dc2626;color:#fff' : ''}" onclick="window.__qrFilter['${key}']='all';qrSetTab('${key}','review','${o.redraw}',${i})">${i + 1}</button>`; }).join('')}</div>
              </div>`;
          } else {
            const f = window.__qrFilter[key] || 'all';
            const chip = (k, l) => `<button class="filter-pill nowrap-pill ${f === k ? 'on' : ''}" style="padding:10px 17px;" onclick="qrSetFilter('${key}','${k}','${o.redraw}')">${l}</button>`;
            const keep = q => f === 'all' || (f === 'bad' && qrOutcome(q) === 'bad') || (f === 'skip' && qrOutcome(q) === 'skip') || (f === 'mark' && q.marked);
            const cards = qs.map((q, i) => {
              if (!keep(q)) return '';
              const oc = qrOutcome(q);
              const badge = { ok: ['Correct', '#16a34a'], bad: ['Incorrect', '#dc2626'], skip: ['Skipped', '#64748b'] }[oc];
              const opts = (q.options || []).map((opt, oi) => {
                const cls = o.reveal ? (oi === q.correct ? 'ok' : (oi === q.sel ? 'no' : '')) : (oi === q.sel ? (oc === 'ok' ? 'ok' : 'no') : '');
                return `<div class="ar-opt ${cls}" style="margin-bottom:10px;padding:12px 14px;"><span class="l">${String.fromCharCode(65 + oi)}</span><span class="text-sm flex-1">${escapeHtml(opt)}</span></div>`;
              }).join('');
              return `<div class="ar-card ar-o-${oc} mb-3" id="qr-q-${i}"><div class="flex items-start justify-between gap-4 mb-4"><div class="text-sm font-semibold" style="min-width:0;line-height:1.45;">${i + 1}. ${escapeHtml(q.text || '')}</div><span class="flex-shrink-0 text-xs font-bold" style="padding:7px 14px;margin-top:-2px;white-space:nowrap;border-radius:14px;corner-shape:squircle;background:${badge[1]}1f;color:${badge[1]}">${badge[0]}</span></div>${opts}${q.marked ? `<div class="text-xs mt-1" style="color:#dc2626;font-weight:700">Marked for review</div>` : ''}</div>`;
            }).join('') || '<div class="ar-card text-center" style="color:var(--sub)">Nothing here. Nice.</div>';
            body = `${o.reveal ? '' : `<p class="qr-note">The right answers show once you pass this quiz.</p>`}
              <div class="qr-pills flex gap-2 mb-3 flex-wrap" style="padding:4px 0 10px;margin:0 0 4px;">${chip('all','All')}${chip('bad','Incorrect')}${chip('skip','Skipped')}${chip('mark','Marked')}</div>${cards}`;
          }
          return `
            <div class="ar-root ar-page qr-page" id="exam-scroll-container"><div class="ar-in">
              ${(typeof wsHeader === 'function') ? wsHeader(o.title, '', o.backFn) : `<div class="ar-top" style="justify-content:flex-start;"><button onclick="${o.backFn}" class="ws-circ ws-back" aria-label="Back">${IconBold('back','w-5 h-5')}</button><div class="ar-title grad-text">${escapeHtml(o.title)}</div></div>`}
              <div class="ar-fade">
                <div class="ar-tabs mb-3">${tabBtn('overview','Overview')}${tabBtn('review','Review answers')}</div>
                ${body}
              </div>
              ${o.footer ? `<div class="ar-end">${o.footer}</div>` : ''}
            </div></div>`;
        }

        // ---- Course quiz results ----
        function courseQuizResultHTML(course, item){
          const idxs = courseQuizQIdx(item), all = item.questions || [], answers = courseQuizAnswers[item.id] || [], marks = window.__cqMark[item.id] || {};
          const graded = item.type === 'gradedQuiz', pm = coursePassMarkOf(item);
          let score = 0; idxs.forEach(i => { if (answers[i] === all[i].correct) score++; });
          const n = idxs.length, pct = n ? Math.round(score / n * 100) : 0, ok = !graded || pct >= pm;
          const all2 = courseAllItems(course); const k2 = all2.findIndex(x => x.id === item.id); const nx = k2 > -1 ? all2[k2 + 1] : null;
          const st = graded ? courseCertStatus(course) : null;
          const title = !graded ? 'Practice done' : ok ? 'You passed' : 'Not passed yet';
          const sub = `${score} of ${n} right${graded ? ', pass mark ' + pm + '%' : ''}`;
          const act = !ok ? `<button onclick="cqRetake()" class="act">Retake</button>`
            : nx ? `<button onclick="courseLessonNext('${course.id}','${nx.id}')" class="act">Continue</button>`
            : `<button onclick="openCourseDetail('${course.id}')" class="act">Finish</button>`;
          const cell = (v, l) => `<div class="cell"><b>${v}</b><span>${l}</span></div>`;
          const cells = graded ? cell(pm + '%', 'Pass mark') + cell(st && st.avg !== null ? st.avg + '%' : '—', 'Course grade') + act
            : cell(score + '/' + n, 'Right') + cell('Practice', 'Not graded') + act;
          const card = `<div class="cxq-card"><div class="top"><span class="tx"><b>${title}</b><small>${sub}</small></span><span class="pc ${graded ? (ok ? 'ok' : 'no') : ''}">${pct}%</span></div><div class="row">${cells}</div></div>`;
          const improve = ok && graded && st && !st.gradeOk ? `<button onclick="cqRetake()" class="cxq-lnk">Your course grade is below the ${st.need}% the certificate needs. Retake to raise it</button>` : '';
          const extra = `${!ok ? `<p class="cxq-tip">You need ${pm}% to pass this quiz. Go over the lesson again, then retake it.</p>` : ''}${improve}`;
          const reveal = !graded || ok;
          const footer = `<button onclick="openCourseDetail('${course.id}')" class="sheet-pill">Back to course</button>`
            + (!ok ? `<button onclick="cqRetake()" class="sheet-pill sheet-pill-go">Retake</button>`
              : nx ? `<button onclick="courseLessonNext('${course.id}','${nx.id}')" class="sheet-pill sheet-pill-go">Continue</button>`
              : `<button onclick="cqRetake()" class="sheet-pill sheet-pill-go">Retake</button>`);
          return qrResultHTML({ tus: ok && (graded || pct >= 50) ? 'star' : 'front', key: 'c-' + item.id, title: item.title, backFn: 'courseItemGoBack()', redraw: 'cqCourseRedraw', card, extra, footer, reveal,
            qs: idxs.map((qi, k) => ({ text: all[qi].text, options: all[qi].options, correct: all[qi].correct, sel: answers[qi], marked: !!marks[k] })) });
        }
        function cqRetake(){
          const id = currentCourseItemId;
          delete window.__cqIdx[id]; delete window.__cqMark[id]; delete window.__qrTab['c-' + id]; delete window.__qrFilter['c-' + id];
          retryCourseQuiz();
        }
        window.cqRetake = cqRetake; window.cqCourseRedraw = function(){ cqRerender(courseItemDetailHTML()); };

        // ---- Space quiz results (members) ----

        // Under a lesson: the very next part floats as a card, the parts after it rest on the page separated by thin lines
        function courseLessonQueueHTML(course, item){
          const all = courseAllItems(course);
          const k = all.findIndex(x => x.id === item.id);
          const nx = k > -1 ? all[k + 1] : null;
          if (!nx) return '';
          const lists = (course.modules || []).map(m => m.items || []).concat([course.finalItems || []]);
          const home = lists.find(l => l.some(x => x.id === nx.id)) || [];
          const later = home.slice(home.findIndex(x => x.id === nx.id) + 1);
          const meta = (it) => [courseItemTypeLabel(it.type), (it.questions && it.questions.length && courseItemIsQuiz(it.type)) ? it.questions.length + (it.questions.length === 1 ? ' question' : ' questions') : it.duration].filter(Boolean).map(escapeHtml).join(', ');
          const state = (it) => isCourseItemComplete(it) ? `<span class="cx-done">${cxIcon('check', 15, 2.8)}</span>` : `<span class="lq-go">${cxIcon('right', 18, 2.4)}</span>`;
          const go = (it) => `courseLessonNext('${course.id}','${it.id}')`;
          const row = (it, cls) => `<button type="button" onclick="${go(it)}" class="${cls} cx-t-${cxItemTint(it.type)}"><div class="cx-chip">${cxIcon(cxItemIcon(it.type), 20)}</div><span class="lq-t"><b>${escapeHtml(it.title)}</b><small>${meta(it)}</small></span>${state(it)}</button>`;
          return `<div class="lq">
            <div class="lq-h">Up next</div>
            ${row(nx, 'lq-next')}
            ${later.length ? `<div class="lq-h lq-h2">Later in this module</div><div class="lq-list">${later.map(it => row(it, 'lq-row')).join('')}</div>` : ''}
          </div>`;
        }

        function courseItemDetailHTML(){
          const { course, item } = findCourseItem();
          if (!course || !item) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const isQuiz = courseItemIsQuiz(item.type);
          if (isQuiz && courseQuizTakeMode(course, item)) return courseQuizTakeHTML(course, item);
          if (isQuiz && courseQuizSubmitted[item.id] && (item.questions || []).length && (typeof courseIsStudentView !== 'function' || courseIsStudentView(course))) return courseQuizResultHTML(course, item);
          const done = isCourseItemComplete(item);
          const media = (box) => `<div class="bg-black overflow-hidden flex items-center justify-center" style="border-radius:28px;${box}">`;
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5" style="padding-bottom:${isQuiz ? '40' : '110'}px;">
<div class="-mx-5 ov-sticky-wrap cx-hdr-w cx-hdr-c">${menuOverlayHeader(escapeHtml(item.title), courseItemMenuOpen, 'toggleCourseItemMenu', courseItemMenuHTML(course, item), {backFn: 'courseItemGoBack', shortDashes: true, dotsMenuIcon: true, titleLeft: true, deskCrumb: courseDeskCrumb(course.id, item.title)})}</div>
                <div style="display:flex;gap:8px;margin:2px 0 14px;"><span class="cxs-pill">${escapeHtml(courseItemTypeLabel(item.type))}</span>${(() => {
                  const tEnd = isQuiz && courseQuizTimed(course, item) ? courseQuizDeadline(item.id) : 0;
                  if (tEnd) { const tl = Math.max(0, Math.ceil((tEnd - Date.now()) / 1000)); return `<span class="cxs-pill cxq-pilltimer${tl <= 60 ? ' low' : ''}" id="cxq-timer" data-end="${tEnd}" data-item="${item.id}">${cxIcon('clock', 13, 2.4)} <b>${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}</b><span>left</span></span>`; }
                  return item.duration ? `<span class="cxs-pill">${cxIcon('clock', 13, 2.4)} ${escapeHtml(item.duration)}</span>` : '';
                })()}${done ? `<span class="cxs-pill cxs-pdone">${cxIcon('check', 13, 2.6)} Completed</span>` : ''}</div>
                ${item.type === 'video' ? `
                  ${media('aspect-ratio:16/9;')}
                    ${item.mediaUrl
                      ? `<video id="course-video-${item.id}" src="${item.mediaUrl}#t=1" data-thumb="1" preload="metadata" class="w-full h-full object-cover" controls controlsList="nodownload noplaybackrate" playsinline onloadedmetadata="checkCourseVideoAudio(this)"></video>`
                      : `<span class="text-white">${Icon('video','w-10 h-10')}</span>`}
                  </div>
                  <div id="course-video-noaudio-${item.id}" class="hidden text-xs text-amber-600 font-semibold mb-3">This video file has no audio track -- the sound is missing from the upload itself, not a playback setting.</div>
                  <div class="mb-3"></div>` : ''}
                ${item.type === 'image' ? `
                  ${media('aspect-ratio:16/9;margin-bottom:12px;')}
                    ${item.mediaUrl ? `<img src="${item.mediaUrl}" class="w-full h-full object-cover" alt="">` : `<span class="text-white">${Icon('camera','w-10 h-10')}</span>`}
                  </div>` : ''}
                ${item.type === 'document' ? `
                  <a href="${item.mediaUrl ? escapeHtml(item.mediaUrl) : '#'}" target="_blank" rel="noopener" class="cx-lrow cx-t-purple ${item.mediaUrl ? '' : 'pointer-events-none opacity-60'}" style="margin-bottom:12px;">
                    <div class="cx-chip">${cxIcon('doc', 18)}</div>
                    <span class="grow"><b>${escapeHtml(item.mediaFileName || item.title)}</b><small>${item.mediaUrl ? 'Tap to open' : 'No file uploaded yet'}</small></span>
                    ${item.mediaUrl ? `<span class="st">${Icon('download','w-4 h-4')}</span>` : ''}
                  </a>` : ''}
                ${item.type === 'audio' ? `
                  ${media('aspect-ratio:21/9;margin-bottom:12px;')}<span class="text-white">${cxIcon('mic', 38)}</span></div>` : ''}
                ${(item.type === 'video' || item.type === 'audio' || item.type === 'image' || item.type === 'document') && item.description ? `
                  <div style="font-size:14.5px;line-height:1.65;color:var(--cx-sub);margin-bottom:18px;">${renderRichText(item.description)}</div>` : ''}
                ${(item.type === 'reading' || item.type === 'assignment' || item.type === 'project') ? `
                  <div class="cx-read" style="font-size:16px;line-height:1.65;color:var(--cx-sub);margin-bottom:18px;max-width:700px;">${item.description ? renderRichText(item.description) : 'No additional content was added for this item yet.'}</div>` : ''}
                ${isQuiz ? courseQuizFormHTML(item) : ''}
                ${!isQuiz ? courseLessonQueueHTML(course, item) : ''}
              </div>
              ${!isQuiz ? `<div class="cx-fl">
                <button onclick="openCourseDetail('${course.id}')" class="cx-btn w" style="width:110px;">Back</button>
                ${(() => {
                  if (!done) return `<button onclick="markCourseItemComplete()" class="cx-btn p">Mark as complete</button>`;
                  // finished: the button moves you on to the next lesson
                  const all = courseAllItems(course); const k = all.findIndex(x => x.id === item.id); const nx = k > -1 ? all[k + 1] : null;
                  return nx ? `<button onclick="courseLessonNext('${course.id}','${nx.id}')" class="cx-btn p cx-next">Next${cxIcon('right', 18, 2.6)}</button>`
                    : `<button onclick="openCourseDetail('${course.id}')" class="cx-btn p cx-next">Back to course</button>`;
                })()}
              </div>` : ''}
            </div>`;
        }

        function courseQuizFormHTML(item){
          const submitted = !!courseQuizSubmitted[item.id];
          const answers = courseQuizAnswers[item.id] || [];
          const all = item.questions || [];
          if (!all.length) return `<div class="bg-gray-50 rounded-3xl p-5 text-sm text-gray-500 text-center mb-5">No questions were added to this quiz yet.</div>`;
          const qc0 = allCourses.find(x => x.id === currentCourseId);
          if (qc0 && courseQuizTimed(qc0, item)) {
            const end = courseQuizDeadline(item.id), secs = courseQuizSeconds(item);
            if (!end) { const nq = courseQuizQIdx(item).length; return cxqCardHTML({ title: 'This quiz is timed', sub: 'The clock starts when you tap Start and keeps running if you leave. When time runs out, it is handed in by itself.',
              right: cxIcon('clock', 26, 2.2), rightCls: 'icn',
              cells: [[courseMinutesLabel(secs / 60), 'Time limit'], [String(nq), nq === 1 ? 'Question' : 'Questions'], [item.type === 'gradedQuiz' ? coursePassMarkOf(item) + '%' : '—', item.type === 'gradedQuiz' ? 'To pass' : 'Practice']],
              act: `<button onclick="startCourseQuiz()" class="act">Start quiz</button>` }); }
            if (Date.now() >= end) setTimeout(() => { if (!courseQuizSubmitted[item.id] && currentCourseItemId === item.id) { let quit = false; try { quit = !!localStorage.getItem(courseQuizQuitKey(item.id)); localStorage.removeItem(courseQuizQuitKey(item.id)); } catch (e) {} submitCourseQuiz(); openAppAlertModal(quit ? 'Your quiz ended when you left it. It was handed in with the answers you had picked.' : "Time's up. Your quiz was handed in with the answers you had picked."); } }, 50);
            else setTimeout(courseQuizClockRun, 0);
          }
          const idxs = courseQuizQIdx(item);   // this student's questions (a random mix when the quiz is a question bank)
          let score = 0;
          if (submitted) idxs.forEach(i => { if (answers[i] === all[i].correct) score++; });
          const questions = idxs.map(i => all[i]);
          const qEnd = qc0 && courseQuizTimed(qc0, item) ? courseQuizDeadline(item.id) : 0;
          const qLeft = qEnd ? Math.max(0, Math.ceil((qEnd - Date.now()) / 1000)) : 0;
          return `
            ${idxs.map((qi, k) => { const q = all[qi]; return `
              <div class="bg-white rounded-3xl p-5 shadow-sm mb-3">
                <div class="font-semibold text-gray-800 mb-3">${k + 1}. ${escapeHtml(q.text)}</div>
                ${q.options.map((opt, oi) => {
                  const selected = answers[qi] === oi;
                  // a failed graded quiz does not give away the right answers before the next try
                  const reveal = submitted && (item.type !== 'gradedQuiz' || courseQuizPassed(item));
                  const isCorrectOpt = reveal && oi === q.correct;
                  const isWrongPick = reveal && selected && oi !== q.correct;
                  let cls = 'border-gray-200';
                  if (isCorrectOpt) cls = 'border-emerald-600 bg-emerald-50 text-emerald-700';
                  else if (isWrongPick) cls = 'border-red-400 bg-red-50 text-red-600';
                  else if (selected) cls = 'cq-on';
                  return `<button ${submitted ? 'disabled' : `onclick="selectQuizAnswer(${qi},${oi})" data-cq="${qi}" data-opt="${oi}"`} class="w-full text-left px-4 py-2.5 rounded-2xl border mb-2 text-sm font-medium ${cls}">${escapeHtml(opt)}</button>`;
                }).join('')}
              </div>`; }).join('')}
            ${submitted
              ? (() => {
                  // Result: a floating card in the style of the minimized call card, with its action written out below
                  const c = allCourses.find(x => x.id === currentCourseId);
                  const pct = questions.length ? Math.round(score / questions.length * 100) : 0;
                  const graded = item.type === 'gradedQuiz', pm = coursePassMarkOf(item), ok = !graded || pct >= pm;
                  const all2 = c ? courseAllItems(c) : []; const k2 = all2.findIndex(x => x.id === item.id); const nx = k2 > -1 ? all2[k2 + 1] : null;
                  const title = !graded ? 'Practice done' : ok ? 'You passed' : 'Not passed yet';
                  const sub = `${score} of ${questions.length} right${graded ? ', pass mark ' + pm + '%' : ''}`;
                  const st = c && graded ? courseCertStatus(c) : null;
                  // Same shape as the Festus card: title and detail, the score in the round button, then a row of three cells
                  const act = !ok ? `<button onclick="retryCourseQuiz()" class="act">Retake</button>`
                    : nx && c ? `<button onclick="courseLessonNext('${c.id}','${nx.id}')" class="act">Continue</button>`
                    : c ? `<button onclick="openCourseDetail('${c.id}')" class="act">Finish</button>` : '<span></span>';
                  const cell = (v, l) => `<div class="cell"><b>${v}</b><span>${l}</span></div>`;
                  const cells = graded
                    ? cell(pm + '%', 'Pass mark') + cell(st && st.avg !== null ? st.avg + '%' : '—', 'Course grade') + act
                    : cell(score + '/' + questions.length, 'Right') + cell('Practice', 'Not graded') + act;
                  const improve = ok && graded && st && !st.gradeOk ? `<button onclick="retryCourseQuiz()" class="cxq-lnk">Your course grade is below the ${st.need}% the certificate needs. Retake to raise it</button>` : '';
                  return `<div class="cxq-card"><div class="top"><span class="tx"><b>${title}</b><small>${sub}</small></span><span class="pc ${graded ? (ok ? 'ok' : 'no') : ''}">${pct}%</span></div><div class="row">${cells}</div></div>
                    ${!ok ? `<p class="cxq-tip">You need ${pm}% to pass this quiz. Go over the lesson again, then retake it.</p>` : ''}${improve}${ok && !improve ? `<button onclick="retryCourseQuiz()" class="cxq-lnk">Retake this quiz</button>` : ''}`;
                })()
              : `<button onclick="submitCourseQuiz()" class="ink-btn w-full flex items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm text-white mb-4">Submit</button>`}
`;
        }

        function courseQuizSubmissionHTML(item){
          return `
            <div class="bg-white rounded-3xl p-5 shadow-sm mb-5">
              <div class="font-semibold text-sm text-gray-800 mb-1">Send us your final work</div>
              <div class="text-xs text-gray-500 mb-3">Upload the document, PDF, or file with your completed work for the team to review.</div>
              <input type="file" id="quiz-submission-input-${item.id}" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*" class="hidden" onchange="handleQuizSubmissionFile(event,'${item.id}')">
              ${item.submissionUrl ? `
                <div class="flex items-center gap-2.5 bg-gray-50 rounded-xl p-3">
                  <div class="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,0.12);color:#1E90FF;">${Icon('doc','w-4.5 h-4.5')}</div>
                  <div class="flex-1 min-w-0 text-xs font-semibold text-gray-700 truncate">${escapeHtml(item.submissionFileName || 'Submitted file')}</div>
                  <button onclick="document.getElementById('quiz-submission-input-${item.id}').click()" class="text-xs font-bold flex-shrink-0" style="color:#1E90FF;">Replace</button>
                </div>
                <div class="text-[11px] text-emerald-600 font-semibold mt-2">${item.submissionUploading ? 'Uploading...' : 'Sent to the team'}</div>` : `
                <button onclick="document.getElementById('quiz-submission-input-${item.id}').click()" class="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 font-semibold text-xs border border-dashed border-gray-300 text-gray-500">
                  ${Icon('camera','w-4 h-4')} ${item.submissionUploading ? 'Uploading...' : 'Upload your file'}
                </button>`}
            </div>`;
        }

        function handleQuizSubmissionFile(e, itemId){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const { item } = findCourseItem();
          if (!item || item.id !== itemId) return;
          item.submissionFileName = file.name;
          item.submissionUrl = URL.createObjectURL(file);
          item.submissionUploading = true;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseItemDetailHTML();
          uploadCourseItemMediaToStorage(file, itemId + '-submission').then(remoteUrl => {
            if (remoteUrl) {
              item.submissionUrl = remoteUrl;
            } else {
              openAppAlertModal("This upload didn't reach the team's shared storage, so it may not be visible to them. Please try again in a moment, or send it another way if this keeps happening.");
            }
            item.submissionUploading = false;
            const ov2 = document.getElementById('overlay');
            if (ov2) ov2.innerHTML = courseItemDetailHTML();
            queueSaveUserState();
          });
        }

        // ---- Course creation/editing (teacher side) ----
        function openNewCourse(){
          if (!canCreateCourses()) return;
          resetNewCourseDraft();
          newCourseStep = 1;
          window.__courseWelcomeErr = false;
          newCourseEditingId = null;
          newCourseAddingItemModuleIndex = null;
          newCourseEditingItemIndex = null;
          newCourseAddingItemDraft = null;
          openOverlay('newCourse');
        }

        function openEditCourse(courseId){
          if (!canManageCourse(courseId)) return;
          const c = allCourses.find(x => x.id === courseId);
          if (!c) return;
          newCourseDraft = JSON.parse(JSON.stringify({ title: c.title, description: c.description, deliveryType: c.deliveryType || 'uploaded', modules: c.modules, resources: c.resources || [], finalItems: c.finalItems || [], photo: (courseIsRealCover(c.photo) ? c.photo : null) || null, welcomeVideo: c.welcomeVideo || null, learn: c.learn || [], audience: c.audience || '', price: c.price ? String(c.price) : '', currency: c.currency || 'GHS' }));
          newCourseEditingId = courseId;
          newCourseStep = 1;
          newCourseAddingItemModuleIndex = null;
          newCourseEditingItemIndex = null;
          newCourseAddingItemDraft = null;
          // Opened from a course page: the back arrow returns there
          if (currentOverlayKind === 'courseDetail') overlayReturnTo = 'courseDetail';
          openOverlay('newCourse');
        }

        function rerenderNewCourseOverlay(){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const prevScrollEl = ov.querySelector('.overflow-y-auto');
          const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
          ov.innerHTML = newCourseHTML();
          const newScrollEl = ov.querySelector('.overflow-y-auto');
          if (newScrollEl) newScrollEl.scrollTop = prevScrollTop;
        }

        function setNewCourseDeliveryType(type){
          newCourseDraft.deliveryType = type;
          rerenderNewCourseOverlay();
        }

        function addCourseDraftResource(){
          if (!newCourseDraft.resources) newCourseDraft.resources = [];
          newCourseDraft.resources.push({ id:'res' + Date.now() + Math.random().toString(36).slice(2,6), title:'', type:'video', url:'', duration:'' });
          rerenderNewCourseOverlay();
        }

        function removeCourseDraftResource(ri){
          newCourseDraft.resources.splice(ri, 1);
          rerenderNewCourseOverlay();
        }

        function updateCourseDraftResourceField(ri, field, value){
          newCourseDraft.resources[ri][field] = value;
        }

        function setCourseDraftResourceType(ri, type){
          newCourseDraft.resources[ri].type = type;
          rerenderNewCourseOverlay();
        }

        function courseDraftResourceHTML(r, ri){
          return `
            <div class="flex items-center justify-between gap-2 py-3 mb-1" style="border-bottom:1px solid rgba(107,114,128,0.18);">
              <button onclick="openCourseAddResource('${DRAFT_COURSE_ID}', ${ri})" class="min-w-0 flex-1 flex items-center gap-3 text-left">
                <div class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};">${Icon(courseResInfo(r.type)[2],'w-4 h-4')}</div>
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-gray-800 truncate">${escapeHtml(r.title || 'Untitled resource')}</div>
                  <div class="text-xs text-gray-400 truncate">${courseResInfo(r.type)[1]}${r.fileName ? ', ' + escapeHtml(r.fileName) : ''}${r.duration ? ', ' + escapeHtml(r.duration) : ''}${r.url ? '' : ', No link yet'}</div>
                </div>
              </button>
              <div class="flex items-center gap-1 flex-shrink-0">
                <button onclick="openCourseAddResource('${DRAFT_COURSE_ID}', ${ri})" class="text-gray-400" style="padding:2px;">${Icon('edit','w-4 h-4')}</button>
                <button onclick="removeCourseDraftResource(${ri})" class="text-red-500" style="padding:2px;">${Icon('close','w-4 h-4')}</button>
              </div>
            </div>`;
        }

        function updateNewCourseField(field, value){
          newCourseDraft[field] = value;
        }

        function addCourseDraftModule(){
          newCourseDraft.modules.push({ id:'mod' + Date.now() + Math.random().toString(36).slice(2,6), title:'Module ' + (newCourseDraft.modules.length + 1), description:'', items:[] });
          rerenderNewCourseOverlay();
        }

        function removeCourseDraftModule(mi){
          newCourseDraft.modules.splice(mi, 1);
          if (newCourseAddingItemModuleIndex === mi) { newCourseAddingItemModuleIndex = null; newCourseEditingItemIndex = null; newCourseEditingItemOriginalPlacement = null; newCourseAddingItemDraft = null; }
          rerenderNewCourseOverlay();
        }

        function updateCourseDraftModuleTitle(mi, value){
          newCourseDraft.modules[mi].title = value;
        }

        function updateCourseDraftModuleDescription(mi, value){
          newCourseDraft.modules[mi].description = value;
        }

        function removeCourseDraftItem(mi, ii){
          newCourseDraft.modules[mi].items.splice(ii, 1);
          rerenderNewCourseOverlay();
        }

        function removeCourseDraftFinalItem(ii){
          newCourseDraft.finalItems.splice(ii, 1);
          rerenderNewCourseOverlay();
        }

        // ---- Course module/item drafting (add/edit/remove) ----
        function openAddCourseItemForm(mi){
          newCourseAddingItemModuleIndex = mi;
          newCourseEditingItemIndex = null;
          newCourseEditingItemOriginalPlacement = null;
          newCourseAddingItemDraft = { title:'', type:'video', duration:'', description:'', questions:[], mediaUrl:null, mediaType:null, mediaFileName:null, mediaUploading:false };
          rerenderNewCourseOverlay();
        }

        function openAddFinalItemForm(){
          newCourseAddingItemModuleIndex = 'final';
          newCourseEditingItemIndex = null;
          newCourseEditingItemOriginalPlacement = null;
          newCourseAddingItemDraft = { title:'', type:'project', duration:'', description:'', questions:[], mediaUrl:null, mediaType:null, mediaFileName:null, mediaUploading:false };
          rerenderNewCourseOverlay();
        }

        function openEditCourseItemForm(mi, ii){
          if (!canCreateCourses()) return;
          const it = newCourseDraft.modules[mi].items[ii];
          newCourseAddingItemModuleIndex = mi;
          newCourseEditingItemIndex = ii;
          newCourseEditingItemOriginalPlacement = mi;
          newCourseAddingItemDraft = {
            title: it.title || '',
            type: it.type || 'video',
            duration: it.duration || '',
            description: it.description || '',
            questions: (it.questions || []).map(q => ({ text:q.text || '', options:(q.options || ['', '', '', '']).slice(), correct:q.correct || 0 })),
            mediaUrl: it.mediaUrl || null,
            mediaType: it.mediaType || null,
            mediaFileName: it.mediaFileName || null,
            mediaUploading: false,
          };
          rerenderNewCourseOverlay();
        }

        function openEditFinalItemForm(ii){
          if (!canCreateCourses()) return;
          const it = newCourseDraft.finalItems[ii];
          newCourseAddingItemModuleIndex = 'final';
          newCourseEditingItemIndex = ii;
          newCourseEditingItemOriginalPlacement = 'final';
          newCourseAddingItemDraft = {
            title: it.title || '',
            type: it.type || 'project',
            duration: it.duration || '',
            description: it.description || '',
            questions: (it.questions || []).map(q => ({ text:q.text || '', options:(q.options || ['', '', '', '']).slice(), correct:q.correct || 0 })),
            mediaUrl: it.mediaUrl || null,
            mediaType: it.mediaType || null,
            mediaFileName: it.mediaFileName || null,
            mediaUploading: false,
          };
          rerenderNewCourseOverlay();
        }

        function setAddingItemPlacement(value){
          newCourseAddingItemModuleIndex = value === 'final' ? 'final' : parseInt(value, 10);
          rerenderNewCourseOverlay();
        }

        function cancelAddCourseItem(){
          newCourseAddingItemModuleIndex = null;
          newCourseEditingItemIndex = null;
          newCourseEditingItemOriginalPlacement = null;
          newCourseAddingItemDraft = null;
          rerenderNewCourseOverlay();
        }

        function updateAddingItemField(field, value){
          newCourseAddingItemDraft[field] = value;
        }

        function setAddingItemType(type){
          newCourseAddingItemDraft.type = type;
          rerenderNewCourseOverlay();
        }

        function handleAddingItemMediaSelected(e){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const d = newCourseAddingItemDraft;
          if (!d) return;
          d.mediaType = d.type === 'video' ? 'video' : 'image';
          d.mediaFileName = file.name;
          d.mediaUrl = URL.createObjectURL(file);
          d.mediaUploading = true;
          rerenderNewCourseOverlay();
          const itemId = 'item' + Date.now() + Math.random().toString(36).slice(2,6);
          d.pendingItemId = itemId;
          uploadCourseItemMediaToStorage(file, itemId).then(remoteUrl => {
            if (newCourseAddingItemDraft !== d) return; 
            if (remoteUrl) {
              d.mediaUrl = remoteUrl;
            } else {
              openAppAlertModal("This file uploaded to your device but couldn't reach shared storage, so it will only play for you and will look broken to students. Ask whoever set up the app's backend to create the \"course-media\" storage bucket, then re-upload this file.");
            }
            d.mediaUploading = false;
            rerenderNewCourseOverlay();
          });
        }

        function removeAddingItemMedia(){
          const d = newCourseAddingItemDraft;
          if (!d) return;
          d.mediaUrl = null;
          d.mediaType = null;
          d.mediaFileName = null;
          d.mediaUploading = false;
          rerenderNewCourseOverlay();
        }

        function addAddingItemQuestion(){
          newCourseAddingItemDraft.questions.push({ text:'', options:['', '', '', ''], correct:0 });
          rerenderNewCourseOverlay();
        }

        function removeAddingItemQuestion(qi){
          newCourseAddingItemDraft.questions.splice(qi, 1);
          rerenderNewCourseOverlay();
        }

        function updateAddingItemQuestionText(qi, value){
          newCourseAddingItemDraft.questions[qi].text = value;
        }

        function updateAddingItemOption(qi, oi, value){
          newCourseAddingItemDraft.questions[qi].options[oi] = value;
        }

        function setAddingItemCorrect(qi, oi){
          newCourseAddingItemDraft.questions[qi].correct = oi;
          rerenderNewCourseOverlay();
        }

        function confirmAddCourseItem(){
          const d = newCourseAddingItemDraft;
          if (!d.title.trim()) { openAppAlertModal('Please add a title for this item.'); return; }
          if (d.mediaUploading) { openAppAlertModal('Still uploading the file -- give it a moment and try again.'); return; }
          const isQuiz = courseItemIsQuiz(d.type);
          if (isQuiz && !d.questions.length) { openAppAlertModal('Add at least one question to this quiz.'); return; }
          const item = {
            id: 'item' + Date.now() + Math.random().toString(36).slice(2,6),
            title: d.title.trim(),
            type: d.type,
            duration: d.duration.trim(),
            description: d.description.trim(),
            mediaUrl: (d.type === 'video' || d.type === 'image') ? (d.mediaUrl || null) : null,
            mediaType: (d.type === 'video' || d.type === 'image') ? d.mediaType : null,
            mediaFileName: (d.type === 'video' || d.type === 'image') ? (d.mediaFileName || null) : null,
          };
          if (isQuiz) item.questions = d.questions.map(q => ({ text:q.text.trim(), options:q.options.map(o => o.trim()), correct:q.correct }));
          const targetList = newCourseAddingItemModuleIndex === 'final' ? newCourseDraft.finalItems : newCourseDraft.modules[newCourseAddingItemModuleIndex].items;
          if (newCourseEditingItemIndex !== null) {
            const originalList = newCourseEditingItemOriginalPlacement === 'final' ? newCourseDraft.finalItems : newCourseDraft.modules[newCourseEditingItemOriginalPlacement].items;
            const existing = originalList[newCourseEditingItemIndex];
            item.id = existing.id;
            if (originalList === targetList) {
              targetList[newCourseEditingItemIndex] = item;
            } else {
              originalList.splice(newCourseEditingItemIndex, 1);
              targetList.push(item);
            }
          } else {
            targetList.push(item);
          }
          newCourseAddingItemModuleIndex = null;
          newCourseEditingItemIndex = null;
          newCourseEditingItemOriginalPlacement = null;
          newCourseAddingItemDraft = null;
          rerenderNewCourseOverlay();
        }

        // 0 = free. The number saved here is only what is SHOWN
        function coursePriceFromDraft(d){
          const n = Math.round(parseFloat(d.price) || 0);
          return n > 0 ? n : 0;
        }

        async function publishNewCourse(){
          if (newCourseEditingId ? !canManageCourse(newCourseEditingId) : !canCreateCourses()) return;
          const d = newCourseDraft;
          if (!d.title.trim()) { openAppAlertModal('Please add a course title.'); return; }
          if (d.welcomeVideo && d.welcomeVideo.uploading) { openAppAlertModal('Your welcome video is still uploading. Please wait a moment.'); return; }
          if (!courseDraftHasFace(d)) { window.__courseWelcomeErr = true; rerenderNewCourseOverlay(); openAppAlertModal('Please add a cover picture or a welcome video to continue. Students see it first.'); return; }
          if (d.price !== '' && d.price !== undefined && !(parseFloat(d.price) >= 0)) { openAppAlertModal('Enter a valid price, or leave it empty for a free course.'); return; }
          if (!d.modules.length || !d.modules.some(m => m.items.length)) { openAppAlertModal('Add at least one module with at least one item.'); return; }
          if (newCourseEditingId) {
            const c = allCourses.find(x => x.id === newCourseEditingId);
            if (c) {
              c.title = d.title.trim();
              c.description = d.description.trim();
              c.deliveryType = d.deliveryType || 'uploaded';
              c.modules = d.modules;
              c.resources = d.resources || [];
              c.finalItems = d.finalItems || [];
              c.photo = d.photo || null;
              c.welcomeVideo = d.welcomeVideo || null;
              c.learn = (d.learn || []).map(x => String(x).trim()).filter(Boolean); c.audience = (d.audience || '').trim();
              c.price = coursePriceFromDraft(d); c.currency = d.currency || 'GHS';
              const synced = await postCourseInsertRemote(c);
              if (!synced) openAppAlertModal("We couldn't save your changes right now. Please check your connection and try again.");
              if (c.opportunityId) {
                const job = findJob(c.opportunityId);
                if (job) {
                  job.title = c.title;
                  job.description = c.description;
                  if (c.photo) job.coverImage = c.photo;
                  await postOpportunityInsertRemote(job);
                  const jobsContentEl = document.getElementById('jobs-content');
                  if (jobsContentEl) jobsContentEl.innerHTML = jobsContent();
                }
              }
            }
            newCourseEditingId = null;
            resetNewCourseDraft();
            closeOverlay();
            classroomAreaTab = 'courses';
            renderStudy();
            return;
          }
          const course = {
            id: 'course' + Date.now(),
            createdBy: (typeof currentUserId !== 'undefined' && currentUserId) ? currentUserId : null,
            org: TEAM_STITCH_TEACHER,
            title: d.title.trim(),
            description: d.description.trim(),
            deliveryType: d.deliveryType || 'uploaded',
            modules: d.modules,
            resources: d.resources || [],
            finalItems: d.finalItems || [],
            photo: d.photo || null,
            welcomeVideo: d.welcomeVideo || null,
            learn: (d.learn || []).map(x => String(x).trim()).filter(Boolean),
            audience: (d.audience || '').trim(),
            price: coursePriceFromDraft(d),
            currency: d.currency || 'GHS',
            announcements: [], 
            enrolledUsers: [], 
            colorIndex: Math.floor(Math.random() * blueCardPalette.length),
            motifIndex: Math.floor(Math.random() * classCardMotifs.length),
          };
          allCourses.unshift(course);
          const synced = await postCourseInsertRemote(course);
          if (!synced) openAppAlertModal("We couldn't publish this course right now. Please check your connection and try again.");
          resetNewCourseDraft();
          closeOverlay();
          classroomAreaTab = 'courses';
          renderStudy();
        }

        // ---- Course enrolled people (who's enrolled, with email + username) ----
        function openCourseEnrolledPeople(courseId){
          coursePeopleViewingId = courseId;
          if (currentOverlayKind === 'courseDetail') overlayReturnTo = 'courseDetail';
          openOverlay('coursePeople');
          refreshCoursesThen('coursePeople');
        }

        let courseStudentsFilter = 'all'; // all | progress | done | notstarted
        function setCourseStudentsFilter(k){
          courseStudentsFilter = k;
          const ov = document.getElementById('overlay');
          if (!ov) return;
          // Keep the scroll position: re-rendering recreates the scroller, which used to jump back to the top.
          const sc = ov.querySelector('.cx-page');
          const top = sc ? sc.scrollTop : 0;
          ov.innerHTML = courseEnrolledPeopleHTML();
          const sc2 = ov.querySelector('.cx-page');
          if (sc2) {
            sc2.scrollTop = top;
            requestAnimationFrame(() => { const s3 = ov.querySelector('.cx-page'); if (s3) s3.scrollTop = top; });
          }
        }
        function courseStudentRowHTML(p, last){
          const pct = Math.max(0, Math.min(100, Number(p.progress) || 0));
          const hasP = p.progress !== undefined;
          const tint = pct >= 100 ? 'green' : 'blue';
          return `
            <div class="cx-person cx-t-${tint}">
              <div class="av">${escapeHtml(((p.name || p.username || '?').trim()[0] || '?').toUpperCase())}</div>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:600;font-size:14.5px;color:var(--cx-fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name || 'Unnamed')}</div>
                <div style="font-size:12.5px;color:var(--cx-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.username ? '@' + escapeHtml(p.username) : ''}${p.username && p.email ? ', ' : ''}${p.email ? escapeHtml(p.email) : ''}</div>
                ${hasP ? `<div class="cx-bar" style="margin-top:8px;height:5px;"><i style="width:${pct}%"></i></div>` : ''}
              </div>
              ${hasP ? `<div style="text-align:right;font-family:'Gendy','Inter',sans-serif;font-size:16px;color:${pct >= 100 ? '#12905A' : 'var(--cx-fg)'};">${pct >= 100 ? 'Done' : pct + '%'}</div>` : ''}
            </div>`;
        }
        function courseEnrolledPeopleHTML(){
          const c = allCourses.find(x => x.id === coursePeopleViewingId);
          if (!c) return `${overlayHeader('People', '20px', null, null, { right: true, pb: '20px', deskCrumb: courseDeskCrumb(coursePeopleViewingId, 'People') })}<div class="p-5 text-center text-gray-400 text-sm">This course is no longer available.</div>`;
          const people = c.enrolledUsers || [];
          const manager = canManageCourse(c);
          const empty = `<div class="cx-empty"><div style="display:flex;justify-content:center;margin-bottom:8px;">${cxIcon('users', 24)}</div>No one has enrolled yet.</div>`;
          let body;
          if (!manager) {
            body = `<div class="cx-sec" style="margin-top:4px;"><h3>${people.length} enrolled</h3></div>` +
              (people.length ? people.map((p, i) => courseStudentRowHTML(Object.assign({}, p, { progress: undefined }), i === people.length - 1)).join('') : empty);
          } else {
            const A = courseAnalyticsCollect(c);
            const filters = [['all', 'All', people.length], ['progress', 'In progress', A.inProgress.length], ['done', 'Done', A.completed.length], ['notstarted', 'Not started', A.notStarted.length]];
            const pool = courseStudentsFilter === 'progress' ? A.inProgress : courseStudentsFilter === 'done' ? A.completed : courseStudentsFilter === 'notstarted' ? A.notStarted : people;
            const sorted = pool.slice().sort((x, y) => (Number(y.progress) || 0) - (Number(x.progress) || 0));
            body = `
              <div class="cx-hdr"><h2>${escapeHtml(c.title)}</h2><p>${people.length} learner${people.length === 1 ? '' : 's'}</p></div>
              <div class="cx-stats"><div class="cx-stat cx-t-blue"><small>Students</small><b>${people.length}</b></div><div class="cx-stat cx-t-green"><small>Completed</small><b>${A.completionRate}%</b></div><div class="cx-stat cx-t-purple"><small>Avg progress</small><b>${A.avgProgress}%</b></div></div>
              ${A.modules.length && people.length ? `
                <div class="cx-acard" style="margin-top:4px;">
                  <div class="t" style="margin-bottom:12px;">Module completion</div>
                  ${A.modules.map(m => `<div style="margin-bottom:12px;"><div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;margin-bottom:5px;color:var(--cx-fg);"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:8px;">${escapeHtml(m.title)}</span><span>${m.pct}%</span></div><div class="cx-bar cx-t-blue"><i style="width:${m.pct}%"></i></div></div>`).join('')}
                </div>` : ''}
              <div style="display:flex;gap:10px;margin:4px 0 14px;">
                <button onclick="openCourseAnalytics('${c.id}')" class="cx-btn p cx-flat" style="height:46px;font-size:14px;box-shadow:none;background:#1E90FF;">${cxIcon('chart', 17)} Full analytics</button>
                <button onclick="openCourseDetail('${c.id}'); setTimeout(function(){ setCourseDetailTab('engage'); }, 0);" class="cx-btn w" style="height:46px;font-size:14px;box-shadow:none;background:var(--cx-pill);color:var(--cx-fg);">${cxIcon('megaphone', 17)} Announce</button>
              </div>
              <div class="cx-pills" style="margin-bottom:12px;">
                ${filters.map(([k, label, n]) => `<button onclick="setCourseStudentsFilter('${k}')" class="cx-pill${courseStudentsFilter === k ? ' on' : ''}">${label} ${n}</button>`).join('')}
              </div>
              ${sorted.length ? sorted.map((p, i) => courseStudentRowHTML(p, i === sorted.length - 1)).join('') : (people.length ? '<div class="cx-empty">No one in this group.</div>' : empty)}`;
          }
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto px-5 pb-8 cx-page">
<div class="-mx-5 cx-hdr-w">${overlayHeader(manager ? 'Students' : 'People', '20px', null, null, { right: true, pb: '20px', deskCrumb: courseDeskCrumb(c.id, manager ? 'Students' : 'People') })}</div>
                ${body}
              </div>
            </div>`;
        }

        // ---- Course analytics (creator/admin view: enrolment, completion, drop-off, progress)
        // ----
        let courseAnalyticsViewingId = null;
        // Writes the signed-in student's own enrolment / progress / leave record through the
        // course_report_self RPC (security definer
        async function courseReportSelf(courseId, action, entry){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.rpc('course_report_self', { p_course_id: courseId, p_action: action, p_entry: entry || {} });
            if (error) { console.warn('Course progress did not sync (course_report_self):', error); return false; }
            return true;
          } catch (e) { console.warn('Course progress sync threw:', e); return false; }
        }
        // Pull the latest roster/progress before the creator looks at People or Analytics.
        async function refreshCoursesThen(kind){
          try { await loadCoursesRemote(); } catch (e) {}
          const fn = kind === 'courseAnalytics' ? courseAnalyticsHTML : courseEnrolledPeopleHTML;
          if (typeof dlRerender === 'function') dlRerender(kind, fn);
          else { const ov = document.getElementById('overlay'); if (ov && currentOverlayKind === kind) ov.innerHTML = fn(); }
        }
        function openCourseAnalytics(courseId){
          courseAnalyticsViewingId = courseId;
          if (currentOverlayKind === 'courseDetail') overlayReturnTo = 'courseDetail';
          openOverlay('courseAnalytics');
          refreshCoursesThen('courseAnalytics');
        }

        function courseAllItems(c){
          return (c.modules || []).flatMap(m => m.items || []).concat(c.finalItems || []);
        }

        function syncMyCourseProgress(courseId){
          const c = allCourses.find(x => x.id === courseId);
          if (!c || !enrolledCourseIds.includes(courseId)) return;
          getCurrentUserId().then(myId => {
            if (!myId || !c.enrolledUsers) return;
            const u = c.enrolledUsers.find(x => x.id === myId);
            if (!u) return;
            const items = courseAllItems(c);
            const ids = items.filter(it => isCourseItemComplete(it)).map(it => it.id);
            u.doneIds = ids;
            u.done = ids.length;
            u.progress = items.length ? Math.round((ids.length / items.length) * 100) : 0;
            u.lastActive = Date.now();
            if (items.length && ids.length >= items.length) { if (!u.completedAt) u.completedAt = Date.now(); }
            else delete u.completedAt;
            const quiz = {};
            items.filter(it => courseItemIsQuiz(it.type) && courseQuizSubmitted[it.id]).forEach(it => {
              const qs = it.questions || [], ans = courseQuizAnswers[it.id] || [];
              const idxs = courseQuizQIdx(it);
              if (idxs.length) quiz[it.id] = Math.round((idxs.filter(i => ans[i] === qs[i].correct).length / idxs.length) * 100);
            });
            u.quiz = quiz;
            courseReportSelf(courseId, 'progress', { progress: u.progress, done: u.done, doneIds: u.doneIds, quiz: u.quiz });
          });
        }

        function courseAnalyticsCollect(c){
          const DAY = 86400000, now = Date.now();
          const users = c.enrolledUsers || [];
          const left = c.leftUsers || [];
          const items = courseAllItems(c);
          const pctOf = u => Math.max(0, Math.min(100, Number(u.progress) || 0));
          const completed = users.filter(u => pctOf(u) >= 100 || u.completedAt);
          const notStarted = users.filter(u => pctOf(u) === 0);
          const inProgress = users.filter(u => !completed.includes(u) && pctOf(u) > 0);
          const everEnrolled = users.length + left.length;
          const avgProgress = users.length ? Math.round(users.reduce((n, u) => n + pctOf(u), 0) / users.length) : 0;
          const active7 = users.filter(u => u.lastActive && now - u.lastActive <= 7 * DAY && !completed.includes(u));
          const stalled = users.filter(u => !completed.includes(u) && pctOf(u) > 0 && u.lastActive && now - u.lastActive > 14 * DAY);
          const durations = completed.filter(u => u.completedAt && u.enrolledAt).map(u => (u.completedAt - u.enrolledAt) / DAY);
          const avgDays = durations.length ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10 : null;
          const buckets = [
            { label: '0%', n: users.filter(u => pctOf(u) === 0).length },
            { label: '1-25', n: users.filter(u => pctOf(u) >= 1 && pctOf(u) <= 25).length },
            { label: '26-50', n: users.filter(u => pctOf(u) >= 26 && pctOf(u) <= 50).length },
            { label: '51-75', n: users.filter(u => pctOf(u) >= 51 && pctOf(u) <= 75).length },
            { label: '76-99', n: users.filter(u => pctOf(u) >= 76 && pctOf(u) <= 99).length },
            { label: '100%', n: completed.length },
          ];
          const WEEKS = 8;
          const wk = insightsWeekBuckets(WEEKS);
          const enrolledW = new Array(WEEKS).fill(0), leftW = new Array(WEEKS).fill(0), doneW = new Array(WEEKS).fill(0);
          users.forEach(u => { const i = wk.idxOf(u.enrolledAt); if (i >= 0) enrolledW[i]++; });
          left.forEach(u => { const i = wk.idxOf(u.leftAt); if (i >= 0) leftW[i]++; });
          completed.forEach(u => { const i = wk.idxOf(u.completedAt); if (i >= 0) doneW[i]++; });
          const modules = (c.modules || []).map((m, mi) => {
            const ids = (m.items || []).map(it => it.id);
            const finished = ids.length ? users.filter(u => ids.every(id => (u.doneIds || []).includes(id))).length : 0;
            return { title: m.title || ('Module ' + (mi + 1)), pct: users.length && ids.length ? Math.round((finished / users.length) * 100) : 0, finished };
          });
          const itemRates = items.map(it => {
            const n = users.filter(u => (u.doneIds || []).includes(it.id)).length;
            return { title: it.title || 'Untitled', type: it.type, n, pct: users.length ? Math.round((n / users.length) * 100) : 0 };
          });
          const quizzes = items.filter(it => courseItemIsQuiz(it.type)).map(it => {
            const scores = users.map(u => u.quiz && u.quiz[it.id]).filter(v => typeof v === 'number');
            return { title: it.title || 'Quiz', takers: scores.length, avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null };
          });
          const withQuiz = quizzes.filter(q => q.avg !== null);
          const avgQuiz = withQuiz.length ? Math.round(withQuiz.reduce((a, q) => a + q.avg, 0) / withQuiz.length) : null;
          const leftAvg = left.length ? Math.round(left.reduce((n, u) => n + (Number(u.progress) || 0), 0) / left.length) : 0;
          return {
            users, left, items, completed, notStarted, inProgress, everEnrolled, avgProgress, active7, stalled, avgDays, buckets,
            labels: wk.labels, enrolledW, leftW, doneW, modules, itemRates, quizzes, avgQuiz, leftAvg,
            completionRate: users.length ? Math.round((completed.length / users.length) * 100) : 0,
            retention: everEnrolled ? Math.round((users.length / everEnrolled) * 100) : 100,
            dropoutRate: everEnrolled ? Math.round((left.length / everEnrolled) * 100) : 0,
            noTracking: users.length > 0 && users.every(u => u.progress === undefined),
          };
        }

        // Plain-language explainer shown under each chart title on the Course analytics page
        const CA_DESCRIPTIONS = {
          'Where learners are': 'Every learner who has enrolled, grouped by how far along they are. A big completed slice is a good sign, and a big not started slice means people sign up but never begin.',
          'Success vs. drop-off': 'The share of learners who finished the course next to the share who stayed. The rings show how well the course keeps people going through to the end.',
          'Progress spread': 'How many learners sit at each progress level. Bars piled at the low end suggest people stall early, and bars at the high end mean most are close to finishing.',
          'Enrolments': 'How many new learners joined in each of the last eight weeks. Spikes usually follow a share or a promotion.',
          'Trend': 'Completions, learners who left and new sign-ups, week by week. If the red line climbs above the green one, more people are leaving than finishing.',
          'Module completion': 'The share of enrolled learners who finished every part of each module. Short bars point to the modules that lose people.',
          'Parts people skip most': 'The lessons with the lowest completion, lowest first. These are the parts worth shortening, reordering or explaining more clearly.',
          'Quiz performance': 'The average score on each quiz and how many learners have taken it. A low average can mean a question is unclear or the lesson before it needs work.',
          'Top learners': 'The learners who are furthest through the course right now.',
          'Recently left': 'The learners who left most recently and how far they had got, which shows where people tend to give up.',
        };
        function caCard(title, sub, body){
          const desc = CA_DESCRIPTIONS[title];
          return `<div class="cx-acard">
            <div class="t">${title}</div>
            ${sub ? `<div class="s">${sub}</div>` : ''}
            ${desc ? `<div class="d">${desc}</div>` : '<div style="height:12px;"></div>'}
            ${body}</div>`;
        }
        function caBar(label, pct, right, color){
          return `<div style="margin-bottom:11px;">
            <div class="flex items-center justify-between gap-3" style="margin-bottom:4px;"><div class="text-xs text-gray-600 truncate" style="min-width:0;">${escapeHtml(label)}</div><div class="text-[11px] text-gray-400 flex-shrink-0">${right}</div></div>
            <div style="height:9px;border-radius:6px;background:rgba(107,114,128,0.14);overflow:hidden;"><div style="height:100%;width:${Math.max(pct ? 3 : 0, Math.min(100, pct))}%;border-radius:6px;background:${color};"></div></div>
          </div>`;
        }
        function caRing(pct, color, label){
          const R = 38, C = 2 * Math.PI * R;
          return `<div style="position:relative;width:96px;height:96px;flex-shrink:0;">
            <svg width="96" height="96" viewBox="0 0 96 96" style="transform:rotate(-90deg);"><circle cx="48" cy="48" r="${R}" fill="none" stroke="rgba(107,114,128,0.18)" stroke-width="9"/><circle cx="48" cy="48" r="${R}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.min(100, pct) / 100)}"/></svg>
            <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;"><div class="font-bold text-xl font-display" style="color:${color};line-height:1;">${pct}%</div><div class="text-[10px] text-gray-400" style="margin-top:2px;">${label}</div></div>
          </div>`;
        }

        function courseAnalyticsHTML(){
          const c = allCourses.find(x => x.id === courseAnalyticsViewingId);
          if (!c) return `${overlayHeader('Analytics', '20px', null, null, { right: true, pb: '20px', deskCrumb: courseDeskCrumb(courseAnalyticsViewingId, 'Analytics') })}<div class="p-5 text-center text-gray-400 text-sm">This course is no longer available.</div>`;
          const A = courseAnalyticsCollect(c);
          const C = ACT_COLORS;
          const empty = A.everEnrolled === 0;
          const statusRows = [
            { label: 'Completed', n: A.completed.length, color: C.green },
            { label: 'In progress', n: A.inProgress.length, color: C.blue },
            { label: 'Not started', n: A.notStarted.length, color: C.amber },
            { label: 'Left the course', n: A.left.length, color: C.red },
          ];
          const statusTotal = statusRows.reduce((n, r) => n + r.n, 0);
          let acc = 0;
          const stops = statusRows.filter(r => r.n).map(r => { const from = acc / statusTotal * 100; acc += r.n; return `${r.color} ${from}% ${acc / statusTotal * 100}%`; }).join(', ');
          const pie = statusTotal ? `
            <div class="myact-pie-wrap">
              <div class="myact-pie" style="background:conic-gradient(${stops});"></div>
              <div class="myact-legend">${statusRows.map(r => `<div class="myact-legend-row"><span class="myact-legend-dot" style="background:${r.color};"></span><span class="myact-legend-label">${r.label}</span><span class="myact-legend-val">${r.n} &middot; ${Math.round(r.n / statusTotal * 100)}%</span></div>`).join('')}</div>
            </div>` : statusRows.map(r => caBar(r.label, 0, '0 &middot; 0%', r.color)).join('');
          const maxB = Math.max(1, ...A.buckets.map(b => b.n));
          const progressDist = insightsBarChartHTML(A.buckets.map(b => b.label), A.buckets.map(b => b.n), ROYAL);
          const hardest = A.itemRates.length ? A.itemRates.slice().sort((a, b) => a.pct - b.pct).slice(0, 5) : [];
          const bestQuiz = A.quizzes.filter(q => q.avg !== null);
          const top = A.users.slice().sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0)).slice(0, 5).filter(u => (Number(u.progress) || 0) > 0);
          const recentLeft = A.left.slice().sort((a, b) => (b.leftAt || 0) - (a.leftAt || 0)).slice(0, 5);
          const fmtDate = ts => ts ? new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
          const personRow = (name, username, right, i, n) => `
            <div class="flex items-center gap-3 py-2.5 ${i < n - 1 ? 'border-b border-gray-100' : ''}">
              <div class="ph-av w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">${avFace(name || username, 'user', 'w-4 h-4')}</div>
              <div class="flex-1 min-w-0"><div class="text-sm font-semibold truncate">${escapeHtml(name || 'Unnamed')}</div>${username ? `<div class="text-[11px] text-gray-400 truncate">@${escapeHtml(username)}</div>` : ''}</div>
              <div class="text-xs font-semibold text-gray-500 flex-shrink-0">${right}</div>
            </div>`;
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
            <div class="overflow-y-auto no-scrollbar flex-1 bg-gray-50">
            ${overlayHeader('Analytics', '20px', null, null, { right: true, pb: '20px', deskCrumb: courseDeskCrumb(c.id, 'Analytics') })}
            <div class="p-5 space-y-4 cx-page-in">
              <div class="cx-hdr" style="padding-bottom:0;"><h2>${escapeHtml(c.title || 'Course')}</h2></div>

              <div class="cx-tiles" style="grid-template-columns:1fr 1fr;">
                <div class="cx-stat cx-t-blue" style="padding:14px;"><small>Enrolled</small><b style="font-size:26px;">${A.users.length}</b></div>
                <div class="cx-stat cx-t-purple" style="padding:14px;"><small>Avg progress</small><b style="font-size:26px;">${A.avgProgress}%</b></div>
              </div>
              <button type="button" onclick="downloadCourseAnalytics()" aria-label="Download course analytics" class="course-analytics-dl cx-btn w" style="height:46px;width:100%;font-size:14px;background:var(--cx-pill);color:var(--cx-fg);box-shadow:none;">${Icon('download','w-4 h-4')} Download analytics</button>

              ${A.noTracking ? `<div class="cx-note cx-t-amber">${cxIcon('info', 18)}<div>Progress is recorded as students finish parts, starting from now. Learners who enrolled earlier will appear at 0% until they next open the course.</div></div>` : ''}

              <div class="cx-tiles">
                ${[[A.completionRate + '%', 'Completion rate', 'green'], [A.retention + '%', 'Retention', 'blue'], [A.dropoutRate + '%', 'Drop-out rate', 'orange'], [A.active7.length, 'Active this week', 'blue'], [A.stalled.length, 'Stalled 14d+', 'amber'], [A.avgDays === null ? '--' : A.avgDays + 'd', 'Avg days to finish', 'purple']].map(([v, l, t]) => `<div class="cx-stat cx-t-${t}"><small style="white-space:normal;">${l}</small><b>${v}</b></div>`).join('')}
              </div>

              ${empty ? `<div class="text-center" style="padding:6px 8px 2px;"><div class="font-semibold text-sm text-gray-800">No learners yet</div><div class="text-xs text-gray-400" style="margin-top:4px;">Analytics fill in as students enrol and work through the course.</div></div>` : ''}
              ${(() => { return `
              ${caCard('Where learners are', `${A.everEnrolled} ever enrolled`, pie)}

              ${caCard('Success vs. drop-off', 'Completion and retention', `
                <div class="flex items-center justify-around gap-3">
                  <div class="flex flex-col items-center gap-1">${caRing(A.completionRate, C.green, 'completed')}<div class="text-[11px] text-gray-400">${A.completed.length} of ${A.users.length} enrolled</div></div>
                  <div class="flex flex-col items-center gap-1">${caRing(A.retention, C.blue, 'stayed')}<div class="text-[11px] text-gray-400">${A.left.length} left${A.left.length ? ' at ~' + A.leftAvg + '%' : ''}</div></div>
                </div>`)}

              ${caCard('Progress spread', 'How many learners sit at each progress level', progressDist)}

              ${caCard('Enrolments', 'New learners &middot; last 8 weeks', insightsBarChartHTML(A.labels, A.enrolledW, ROYAL))}

              ${caCard('Trend', 'Completions vs. learners who left', insightsLineChartHTML(A.labels, [
                { name: 'Completed', color: C.green, values: A.doneW, area: true },
                { name: 'Left', color: C.red, values: A.leftW },
                { name: 'Enrolled', color: C.blue, values: A.enrolledW },
              ]))}

              ${A.modules.length ? caCard('Module completion', 'Share of enrolled learners who finished every part', A.modules.map(m => caBar(m.title, m.pct, `${m.pct}% &middot; ${m.finished}`, C.blue)).join('')) : ''}

              ${hardest.length ? caCard('Parts people skip most', 'Lowest completion first', hardest.map(h => caBar(h.title, h.pct, `${h.pct}%`, h.pct >= 60 ? C.green : (h.pct >= 30 ? C.amber : C.red))).join('')) : ''}

              ${bestQuiz.length ? caCard('Quiz performance', `${A.avgQuiz}% average across quizzes`, bestQuiz.map(q => caBar(q.title, q.avg, `${q.avg}% &middot; ${q.takers} taken`, C.purple)).join('')) : ''}

              ${top.length ? caCard('Top learners', 'Furthest through the course', top.map((u, i) => personRow(u.name, u.username, (Number(u.progress) || 0) + '%', i, top.length)).join('')) : ''}

              ${recentLeft.length ? caCard('Recently left', 'Progress when they left', recentLeft.map((u, i) => personRow(u.name, u.username, `${Number(u.progress) || 0}% &middot; ${fmtDate(u.leftAt)}`, i, recentLeft.length)).join('')) : ''}
              `; })()}
              <div style="padding-bottom:max(24px, env(safe-area-inset-bottom));"></div>
            </div>
            </div>
            </div>`;
        }

        async function downloadCourseAnalytics(){
          if (typeof dlCancelActive === 'function' && dlCancelActive()) return;
          const c = allCourses.find(x => x.id === courseAnalyticsViewingId);
          if (!c) return;
          const btns = Array.from(document.querySelectorAll('#course-analytics-dl-btn, .course-analytics-dl'));
          const labels = btns.map(b => b.innerHTML);
          const prog = (typeof dlProgressStart === 'function') ? dlProgressStart(btns) : { to(){}, finish: async () => {}, stop(){} };
          try {
            const jsPDF = await loadJsPdfLib();
            prog.to(45);
            if (typeof loadColmeakPdfFont === 'function') await loadColmeakPdfFont();
            prog.to(75);
            await new Promise(r => setTimeout(r, 80));
            if (prog.cancelled) return;
            buildCourseAnalyticsPdf(jsPDF, c);
            await prog.finish();
          } catch (e) {
            prog.stop();
            console.warn('Course analytics PDF failed:', e);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't prepare your PDF. Check your connection and try again.");
          } finally {
            // the shared download helper puts the buttons back
          }
        }

        function buildCourseAnalyticsPdf(jsPDF, c){
          const A = courseAnalyticsCollect(c);
          const C = ACT_COLORS;
          const doc = new jsPDF({ unit: 'mm', format: 'a4' }); pdfWatermarkInit(doc);
          const PW = 210, PH = 297, M = 14, CW = PW - M * 2, BOTTOM = PH - 18;
          let y = 0;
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
          const typeface = display => (display && useColmeak) ? 'Gendy' : (useMont ? 'Montserrat' : (useColmeak ? 'Gendy' : 'helvetica'));
          const rgb = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
          const fill = h => doc.setFillColor(...rgb(h));
          const stroke = h => doc.setDrawColor(...rgb(h));
          const color = h => doc.setTextColor(...rgb(h));
          const font = (size, bold, display) => { doc.setFont(typeface(display), bold ? 'bold' : 'normal'); doc.setFontSize(size); };
          const ensure = h => { if (y + h > BOTTOM) { doc.addPage(); y = 18; } };
          const clip = (s, w) => { const t = doc.splitTextToSize(txt(s), w); return t[0] || ''; };
          const pdfCard = { page: 0, y: 0 };
          const endCard = () => { if (pdfCard.page && pdfCard.page === doc.getNumberOfPages()) { stroke('#e5e7eb'); doc.setLineWidth(0.3); doc.roundedRect(M - 3, pdfCard.y, CW + 6, y - pdfCard.y + 1, 3, 3, 'S'); } pdfCard.page = 0; };
          const startCard = () => { pdfCard.page = doc.getNumberOfPages(); pdfCard.y = y - 5; };
          const section = (title, sub, need) => {
            endCard(); y += 8; ensure(need || 40); startCard();
            color('#000000'); font(12.5, true, true); doc.text(txt(title), M, y + 2.6);
            y += 7;
            if (sub) { color('#6b7280'); font(8.5, false); doc.text(txt(sub), M, y + 1); y += 5; }
            y += 2;
          };
          const bar = (label, pct, right, hex) => {
            ensure(11);
            color('#374151'); font(9, false); doc.text(clip(label, CW - 40), M, y + 3);
            color('#6b7280'); doc.text(txt(right), M + CW, y + 3, { align: 'right' });
            fill('#e5e7eb'); doc.roundedRect(M, y + 5, CW, 2.6, 1.3, 1.3, 'F');
            if (pct > 0) { fill(hex); doc.roundedRect(M, y + 5, Math.max(2.6, CW * Math.min(100, pct) / 100), 2.6, 1.3, 1.3, 'F'); }
            y += 11;
          };
          const columns = (labels, values, hex) => {
            const H = 38, max = Math.max(1, ...values), n = labels.length, gap = 3, w = (CW - gap * (n - 1)) / n;
            ensure(H + 14);
            labels.forEach((l, i) => {
              const h = values[i] ? Math.max(1.5, (values[i] / max) * (H - 8)) : 0.6;
              const x = M + i * (w + gap);
              fill(values[i] ? hex : '#d1d5db'); doc.roundedRect(x, y + H - 6 - h, w, h, 1, 1, 'F');
              color('#374151'); font(8, true); if (values[i]) doc.text(String(values[i]), x + w / 2, y + H - 8 - h, { align: 'center' });
              color('#9ca3af'); font(7, false); doc.text(txt(l), x + w / 2, y + H - 1, { align: 'center' });
            });
            y += H + 2;
          };
          const tiles = (items) => {
            ensure(24);
            const gap = 3, w = (CW - gap * (items.length - 1)) / items.length;
            items.forEach((it, i) => {
              const x = M + i * (w + gap);
              fill('#f3f4f6'); doc.roundedRect(x, y, w, 19, 3, 3, 'F');
              color(it[2]); font(15, true); doc.text(txt(String(it[0])), x + 4, y + 9);
              color('#6b7280'); font(7.5, false); doc.text(txt(it[1]), x + 4, y + 15);
            });
            y += 23;
          };

          color('#000000'); font(32, true, true); doc.text('COURSE ANALYTICS', PW / 2, 24, { align: 'center' });
          color('#000000'); font(11, false, true); doc.text(clip(c.title || 'Course', CW), PW / 2, 33, { align: 'center' });
          color('#6b7280'); font(9, false);
          doc.text('Generated ' + new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }), PW / 2, 40, { align: 'center' });
          const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
          const intro = `Course Analytics is a summary of how ${txt(c.title || 'this course')} is doing on Stittch: who has enrolled, how far learners have got, who has finished and who has left, and which parts people skip most. `
            + `${txt(c.title || 'This course')} has ${plural(A.users.length, 'learner')} enrolled and ${plural(A.completed.length, 'learner')} who have completed it`
            + (A.users.length ? `, with an average progress of ${A.avgProgress}%. ` : ', so the numbers will fill in as students enrol and work through the course. ')
            + 'This document is a snapshot saved on the date above, so every number reflects the course at that moment and will change as you keep teaching.';
          color('#4b5563'); font(9, false);
          const introLines = doc.splitTextToSize(txt(intro), CW);
          doc.text(introLines, M, 51, { lineHeightFactor: 1.5 });
          y = 51 + introLines.length * 5.2 + 5;

          tiles([[A.users.length, 'Enrolled', C.blue], [A.completed.length, 'Completed', C.green], [A.left.length, 'Left', C.red], [A.avgProgress + '%', 'Avg progress', C.purple]]);
          tiles([[A.completionRate + '%', 'Completion rate', C.green], [A.retention + '%', 'Retention', C.blue], [A.dropoutRate + '%', 'Drop-out rate', C.red], [A.avgDays === null ? '--' : A.avgDays + 'd', 'Avg days to finish', C.amber]]);
          tiles([[A.active7.length, 'Active this week', C.cyan], [A.stalled.length, 'Stalled 14d+', C.amber], [A.notStarted.length, 'Not started', C.gray], [A.avgQuiz === null ? '--' : A.avgQuiz + '%', 'Avg quiz score', C.purple]]);

          const total = Math.max(1, A.everEnrolled);
          section('Where learners are', A.everEnrolled + ' ever enrolled', 50);
          [['Completed', A.completed.length, C.green], ['In progress', A.inProgress.length, C.blue], ['Not started', A.notStarted.length, C.amber], ['Left the course', A.left.length, C.red]]
            .forEach(r => bar(r[0], Math.round(r[1] / total * 100), r[1] + ' - ' + Math.round(r[1] / total * 100) + '%', r[2]));

          section('Progress spread', 'How many learners sit at each progress level', 60);
          columns(A.buckets.map(b => b.label), A.buckets.map(b => b.n), C.blue);

          section('Enrolments', 'New learners, last 8 weeks', 60);
          columns(A.labels, A.enrolledW, C.blue);
          section('Completions', 'Learners who finished, last 8 weeks', 60);
          columns(A.labels, A.doneW, C.green);
          section('Learners who left', 'Last 8 weeks', 60);
          columns(A.labels, A.leftW, C.red);

          if (A.modules.length) {
            section('Module completion', 'Share of enrolled learners who finished every part', 30);
            A.modules.forEach(m => bar(m.title, m.pct, m.pct + '% - ' + m.finished, C.blue));
          }
          const hardest = A.itemRates.slice().sort((a, b) => a.pct - b.pct).slice(0, 8);
          if (hardest.length) {
            section('Parts people skip most', 'Lowest completion first', 30);
            hardest.forEach(h => bar(h.title, h.pct, h.pct + '%', h.pct >= 60 ? C.green : (h.pct >= 30 ? C.amber : C.red)));
          }
          const qz = A.quizzes.filter(q => q.avg !== null);
          if (qz.length) {
            section('Quiz performance', A.avgQuiz + '% average across quizzes', 30);
            qz.forEach(q => bar(q.title, q.avg, q.avg + '% - ' + q.takers + ' taken', C.purple));
          }
          const top = A.users.slice().sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0)).filter(u => (Number(u.progress) || 0) > 0).slice(0, 10);
          if (top.length) {
            section('Top learners', 'Furthest through the course', 30);
            top.forEach(u => bar((u.name || 'Unnamed') + (u.username ? ' (@' + u.username + ')' : ''), Number(u.progress) || 0, (Number(u.progress) || 0) + '%', C.green));
          }

          endCard();
          const pages = doc.getNumberOfPages();
          for (let i = 1; i <= pages; i++) {
            doc.setPage(i);
            color('#9ca3af'); font(7.5, false);
            // Footer brand: the Stittch logo + wordmark in black (same size as the old text), then the
            // document name
            try {
              const LW = 16.4, LH = LW * 204 / 683;
              doc.addImage('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAqsAAADMCAYAAABUdeo6AABT3klEQVR4Xu2dB5R0XVGu6+ZrAEHJGSRHQRBUJAgIKCASJCpIkChRQBAliERFsuSMIoIgCAKCSJYcJCkiUZRkgKvefO96+q/Xvzj2zPTp3vv06e73WavXzDffzAk7vrt2Ve0IY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcZsmX+35fsP4Xn4/N/8j/8QEd8WEd8VEWeMiNPnv/9TRPz7/L3/HRH/FBH/EBFfzc9/i1j8HPSO/29m77qvUC+U+f/JF/wvWXfnjYjzR8Q5IuIMEfEtpQ6pv69FxBci4pMR8emI+EpE/K/SDqg/tQtjdhnGNfUPOGtEXCgizhwR3xER/zUi/jki/jH7xMfye6GxzxhjDoI5iVWeRYLydBFxzog4VwodhA0DPP9fPxK3VeT+SwpWhM/nUgRJtFqw9mO40DhPRHxvRFwuIs6Xk/B/TMEp4clX/k4ClzpGoLLwQLS+NyLeFxGfz8fm91T/h47KTBzXtms/r/3HTIvaOkKVRdxVIuLW2U/OHhHfuuRxvp7t/x0R8ayIeFf+zlDwGmPM3jIHsVpFKpbTS0YshM5ps9SxkDK4y6q27Jk1UfN/DOJYXvkei91nIuLDaamzaO1DnTgRptePiO/PhQZ1899ThA7rsNa96hARRv1hXeL/vxyxmKhfHhGfPeCJWm0bKKtqmVsHFg66FvXihVxfaltHpD48+4igDv5n/kO7S/SF/1x2h+AlEfHgiPh42Zkwxpi9ZttiVdtZDMiXjohL5PYw1jUmY1nexjynLEdVuCKWPpGWOiyv3kZrh4Qq1vCbRsS1I+I0EfE/cvJlEqa8+awKf8OHOsQChXDF2vqqnKxx80BsydVjH5Hl9CghiSsFOw+UNYs8Fne4zFBelA39h35EPXwjP39frNZysRCy+tndoj3aEaBeHhgR98t6om4ob/oQLBvntMDTWMhYiYvMvSPiBfm3XmwYY/aaMSKwJdWP9CwRcaWIxVcGbyZZbSlvioQrkwWCB7/It+S2mn1ZN6OWHwuNn4uI705RhIiU+NkUTcRM9AgzFh1Piog/SwG8T24Bave01yrE+fkFI+KaEYvtYnwcLxMRF1ujcFmssZWMHySi5/0R8Yb0kRRDlxuzPuoniMxnRMRP5SKCxYKspqtatfk9/o6xjDbygIh4hBffxoxmjPFkHfZpXpoF2xSrVCaT7RXTEoRQ7dmAED1MDvCnOUlD3Z6bA0fVyaoT2hRUoXqjiLhd1h1uF9pebo22vmW1fWpaWudYh2OpvoyCxRvbxT8UEVeIiAukWK9oB0J/f1wAGv+HCNVH8PMvRsTbI+KPUrjK3QLsG7k+qhe+IlTxTyVwinFIltKx1J0j3GXuHxGPdD0ZY/aZbYhViUMCby6fFiSsSD2Fap2YZWXFovS2GVRundBUNnVbr/6/Jqptb/tpW/MOEXGziEUQCHXI5NlTVFMWskgRjPLciHjeDluWhiKVd2Lxdtt0i0Gg1rbLu6sNaOtYX+U2cRTyg+Rr9XdlcaFrAEGJ74yIx6XbjKzk+nuzOnI3emhE/FLEwqpNH6mMFa0as2kL8u++cUS8bIf7gTFToPn12zP7hnzERQs9JDcqMhN9aYqXOhRaVM4YNHgjVAnAYfCGKZ9Dkz3+fRKs25iIuae2W4fBMgqsAFnPKvydREdPcThE4op7IlTxUcWXFPQuvaliCz9ZBOtzdtB3r1osSc3202l5w29b/QFf6+oaAJS9Fgu13Z7Uh/R3tLXqD6sBXKIUn1ctCrC2PiGD28DZGFZHYx3W8deVP1MZUv/rpmKTmwh1ipUWyzgLf75uYywzZhfQmMtOFQtyjXlVg2w6nzK+0icfm37ljo9pRK8t22VoEL14bmtuQ6jWRsmWNb6WPAcpkjRp96Za0+SXSP7RS+VqD79PgmVI1wUIFiyXf5X+mh+MiL8sD6lJb9NOtgoSilhTEaoE7Ej4THH/KtaY6BHKt8qvZAuQEJgzekYGNYKk2Bq+c8QiDy0o+wXlKUt1tabq+/ozWdpXEaxVJFXRy1jAvxWYxb0RWnzelP6RuM+AXQOOR2MJZfqQnLxwc+LfsqRWoXrc2LPs/+TSwbWwDuHHTODWnSZe+Buzy7T2K619dd2FqDmCqcSqKvFsuc1ZU7Rsg2q5wiLxdykGe6+CFMGOIGAr4gYRiy08rGkky6/bscvg78gf+5GI+N20eCFkoXd0vK6PRfw2maRcQnUbqK7IDICVl4MEEPJzFlL12W4eEQ/KwClAzGgho3agBYDa61DgwHEp3Sq6Rt12rguMOtBqq1rPdNV0mXlmRDws2+CUi6RdQwvzH8ngUbk5HeWqcdxC76j/08/Vplg8EmyFG0fvccyYfYF+VANKT1rwn8RURpuDYwo/UYGl8MrFerNpo9gUTShMIASxcHLMSX5/68K9JPYIELp9RLw7t7CvExHnzguz5a8PExyf+jOuw+/+WG59YxHGmsKz87vco0e5yqLKCTt3yXJS1oZtQvulfBhs7t65DjehWtOJ6n9lRLwohSqCkLqTa8ec0CDO4pL6ZlGAnzcuC0otd9IC65Chb8KmOXFPgj6ASwwZOWDKcd0YY7ozxaAmiw2pdjgytXfU/xgkdhjoLzvmD0cgn0MECaKYXKFPj4iL5JYgP1cuUixa+iA8+dSfSWDzN6zgCMB5SkS8OrdrazBMa7jfLTO3Z8+o/7FQRlhXcZ/AWjmXla0WDdpqp45JW4TYu25u39IXqhVVbWVbLCs7no934MPzslgiqI12R79BiFmwnor6KGVDm5R4nGIX4qJ5v16LbmOM2Qq9xaqEKr55DKT4X85tYqMMSCfD2dxsxY+Nzj0OlS+TB5a/P0jrMpYQCVT5Cq5iEZWFTn/DNbjWD6a17ufLtnCrupXYwlWBPJ/4iQ4jmrcN5cE56licsVwqmGib6BmoI4L5yA37/IhFMBX9gHJd1he2KbaXtcHqHsDzYmXlg9Xwjen3bcF6Kup335fHDGth2TODh+qIBTDHVFusGmP2ilaC5iS+J09smbPTMQM+z7mKaFyFep3HZyog/FSV4qlF2XMNhCPXRBA9JiKeXN6h5bv8ZIm4nyMIJlI/3bDhoRKbIL9BxOlL030CkVcjUCut6qolCGctqrSIk8jGyspuyR+nxV2CdY7vMSXq1wRNklmBOpdVtVfZcH3ug1CVS1GvexljzOS0EEzHwQSHVfU8aQGc6wDKc2GhxLLK6UCbWle5nnwQfzMi7pbXhx5BbbomQojIctwMJCo2KXMJLqziCBMs0HOzjAvek8wOBMyx/drbT/A4VG5EaWNNv1Y+m7bU51qGQ+SWoP4gq6+CEugz+GCTOuw+gyOSW6Nn6fW1FSojMnpA7zFWuy0aW1iwtaRXedfrTs0+vpMxe03vgRRY6TOAziEg5ziwIGGllJ/ZpiIP4UgicIJSeHeu3bO8JU65F0nlSZlzlBVvVVQGBMZhud2mADwJ+R9/Z6ZG2xYSqmdKoUpOP3xqex+YMDVyc1CqrUdHLD4S5Jv0n2UMU3a1/ncrJFancpVh3NKOlRYRrZB7QeuyHl5vSvbxnYzZe3pY+SoM2OfaIPn1lDCIIcawriKusSJWf71VUdQ/aakQq1ifepezkJWFe3IM44ci4iVrprWS6CJQhHy0w9M+5giTIO+OvyB5VwkEmxItRrA2Eu2PWwnlxlnum1rr54SEKP1F7R23AKyrvLvyfa7Tf5bBOII7RQ9fTNULC4oW7UVlw/gBvV2fdD+9R6t+quuSaYTxUFk3WiLRSr5m5Zzuid6JNsqHsmq9y6HFCu9EmRljGtBbRDHQMcnQaVtbWnrAgIk4wzqnyWYMDHxcA98xch5KPE757nVb8OGZIusza+Qf5TpMtLhwIODnlMXhKBCLBC/xzLhz1MMTpkALnidGxNVLme2TUK1oQcM4Qluhz9wx+zsBhfr/dYPGlEOUxcdr8h4tBSv1RX9FjNFXfrVhjlJyN4PSf7UcA5a1J+oA8aW8y5tQFxm/ERE3KW4s69blMrgPcwO7Dxx6ovbSE56fsZlc0XJravVOqhfei8wv5MOe4p2M2Xt6i1XychJksAtCRwM0VhxSbJF8fx0YnJioiUpn8uDotalhgqTMcWm4R0Tca4MHIFCEyZzJt3d72RTKHvFBIBt+tlOKVQkryppTtWqS/97WtampPqzqN3ylrbNYIN8nQuAXss0oJ+u60CfxAdVRsa1QABntGktbCyR8PprCUUGVLcVqvZayDDDOIo4+lS/Rqs1R7vR/HcPb6j3kRkI/mRrqhLzftFf5r7ZgXxelxmydnj6UgN/eLqGBH7E6dlCWWCEFFn6q8oHdFgzEPMPtUriNTS8kCxaCt5XlYQq0tXjhKW6W0I8oX1KIyfWDn/HZ1wlsWZvQO7NIu18uknR609j+VFG/1EEZrb5SZzwr79JqG1q++R9I4ai2AZuUwVGojcHHc1Epa+4mVFcPykeZLFqWva7VSlivihZP+/ROxuw1vcUqW+q7NFlr6xsri87xHgvBTazcW25XroMsXgRGcWLWWKg3rClnmXlg1RDVIa4LU6A+hPXpsSVRfg9hMmfkAlEF66MiFie0tQiulAVM12/5tW57t0DBfu8rF9M9Wo2H1aKt79+c92vR9upiRK5FLcu8Xmsb7OM7GbO39BarCKWpV82bwiDNFtFYx3smZLbMyEfaOip3XWR1uVFEnH7ENqomO6yz+rsWE+AUyA+RhdIUSBzjboFvJdvgU0WCzwnlYxXasn9axMLKzf+P7VPLaB2ZLlq2bwm9J5T2oEwaLXwYZa2VjzyLys9FxLPyZVpZiYe0Lvs57Njs4zsZs3f0FqtK19NyIuiJhAdWVU2sqzy7fvcaEYvcmrDK3/VGz4B1lNOnYEyd815MhNu2Eo9BdchCqTcSDbhKcHqYhOquLdBaMNx6pg/ht3q2PBADDqVcZD39s4j4ndylqemlNkXCv56KRSBUyxMCh+NXL2HZ67rHoXfrde9e1zXmYBkjXNahhe/U1Mjxf0zZ6HevOsPoT1m8rpIFOUZES7TvmsigDqcIBqMsaeOkCcMCLavZmLYzhrpdPaYee0yew/vX4CeJKNxh3h4RvzzmJbdEyzKqUeG8+5cyfZlyoq7TPobPx78JTiIt2jsjFhbslu4Mw/vJDaM1Y9pxK/Ru+/ROxuw16wyaY2jlnzUl1bdsFeSrh2i55Cp/sCUuUSKzV50gJDpW/f25IOtqTxRQd7GIuGlJz9ZSMAzRQgqGPoXLFhTDSbmKqE3F2TIxwzOwBY37COKVdFBXy/RpPctljmg3gu15ghyVvq+2zaP61VF1ozKUqwu7Hl/O426xqrZs91NZVrfJpn3AGDMRvcXqriZFZqJd1ZooaxqZD0jVBXMSd3oWMhzgDjD0LTwORUv3biet4Z17p8TRRHfLPN1L4qRH3ddJVYKz/kwnlVFf+qieJXCUDULPuUmd1nesz8O1sfSRQul6EfGLJfH6IQoDbddz5O49yyl28l+lTKp7gMp12YK5Rv1T35TzNyLiZpmjlMXTqmOWMcbsFJtMWKvAar8OsnNHlitSmtQJZRUQg2x7zhUyHPCMY2CxwYS4S+4cEggtkqMfB/fhwAuSi+ueEmS9hRlihXtSP3yPhQ3/cL7qg3WT51CwDb8vwcrPNnnGarFV5Dv3557PiVgcz/uG4vc952N6eyP3iCdHxM+WE82oO/2fFhCU67Itav1clmvq+PMRcf2I+OM1DvwwxpidordfH0IHgbRL7gBMvjz3qhG1soYQfa6gnh7WtXXRs/Bs+FXCSc+n+sI6+ZWIuMiG4mZKeHbENX6CvZALwI9ELE5pkxhTdLZOdGqF6kv5IbGqVTiw4a8jFkeGImi4P6ewcZKafhcxKbGj623SLyVSuRb3+GxE3DeP9wUFn5lTs4M8I6P2fy0iLp4Fox0AWUXrVr9EKvWuxQC8Pg8e+YSFqjHmEOgtVr+apyjtEkyynOtcrR6rUDMIzA0JuDH1Lb84fO56W+Bbw/P2Or2q+gX+WApDZQGQZb5FXtEhWOJIqQb0q5dFxJ9GxNciFsfpcuLaPxRhxCLx3HnsLBH5CGs+ugaR+rQH1W216J1kdeX/eR61+ZfmIQA6MrNub5tTxKqs2q+LWORfvXMeTcuxwEIBWGpjfK1p0HCveFJEPDfdXLRoMsaYvWaMeFmHv0kLZbUWzJXqe4c1EU6atIeM/f05I+vbX6QwkTvHSVbZbSJRjpBiYu8F90EMkldV1LpvUUbV6omIQWRylObjUqjSt5bBvRFGf5sf8ZSIOE9E3DgPibhAcSVA9FSBpLa/7D0kRNmKRhxzpCqR6GDxdDxaALPYeGhEPD0PTeAc+ctHLA6ykCWcsv+niPh0RLwrIt4YEa/NXR+w5doYczD0FqtsT7KlzlYpfqAtJvGeUB5spTKZ7BuU/Zjyl/hisqQ8cHPQefdzRaIOoYa1sQdaeBFQd75cjPWwPCtwj3rAusYWMke5yr2B5+B39Dw1uEZ1XescoUSZPCYinhcRtyopt6hXXatuR1fRqvbA/yNU3xIRd41Y5BLVfQ7ZN3VVaiAe7fSZ+aE9sQDSefXUB2IV947qf61AKgdTGWMOht5i9V9ysD1DitU5w2RMeSAG/nGksAOJh7laV5n8xpwgpC1tJkt84wiaYbt7zvDMWCA/nGek9+SiWZ608eGJVZv4gsrCqXaEeLlXxCLpO9BG5bt6nDhc1g5pA3xId4RofU2mlyJyXwFbaidyZZAQlRsCbeDBEYujVPme59k0YOvQkC+qxgygTvgsQ/1WQXLGGHNQ9LAIVRiUseYw0fW+16ZIJGBJrNG5q1L9zeaGhOdYsSqr3Tsane/eE7kAYCUkSXrvRQPb6RKPQ8ZYsIdUdxREMME4CFX5l24iDBVgJUH60YwoJ60SOyBYTOVfKcuu0pexCMCKit/rQ4rP5KqBiObforKWe4DqhX7KR9ZupSPr3aaNMWaW9BaQTNqkWMFayWQ718FWVlUCqwgSgbHbbEzac94GZfLDSgeriimJ9rflokNHr84RWVWxAhPA0qttqw1zxCro3xKZq5btcdCOqCvK/T5ZX2Ny/56ELHQqI/xgrxsRnywJ/XkfpcXCjxKf1ytFxFtL2c65ve8aWuwOc+XOdcw0xpjJ6DWhCwV7EOwiK91cQUx/bA2/TE0msoLMFZ5vbB5YCTAix0lsjmjZZIu7N7wjz9nTt1YLG4R7Re27hbhQv0FE8n2vPLdakNH2EaHXyT5APSNUvzUDfH4yIu6SAVXVl3afaLHI2EfUnnuVT4v+si77+E7bQO4s2hEYfp373Gh2gN5iVZY5LDZfLNuMc4JnxIqFvxhidewApt+X1XLOECQFYyYI1SEpdz6euWR1YtIckLAjjyzb1CRJ189ao7pGzPWqb7VH+gtR4NTVWCv/GGRBZYIh88MPR8Tbc2Hy2xGLSHVSUw0DsLbB2L45hjF9wmxObxG8TXq2021RBal83/VVY1TdFVi2QzD8u+rqYk7luLIeluFx/96rdtg7wErCiMaMHyEnrsgCNYeCrFu3CANlLBgzcUlI4F+oBN9zsz7KGkagm6KJx1i6+V0CiZ6dATm63hzqUKdHMTg+a5BmqxdYqHuJVZUpaaEUcDOmPa6L8oDisoMl9WoR8YK82D6npJpDG54zKp/WbXAO5d76nfYRxTkoqHMZjIfkciZnMN/LCEasCsHKZL0g1d5xAbpyEzxk16JVynoM9LEakLvTTCFWgUKjwb4nIn4wYrGtPIfBCqFD53p/+mRKhK0K78A1sLSxLUyQCilo5ghik9Q4HLuKEBpT/hKE1B9WtltkOqthFPw2wMqLCCcFEJbVsXU4Bgl82oyS648px1XQ4oeBfp3F0yYo0AerLkJVk86mE4gsBWPR4K3n6LEIlGDRAQfrbllSb0eJnzGBjetyVB2t8z5VoLZu30Mos2FAWS+mMpS0eKdN+9y6qK+qPes5GO8QpOeNiKtGxPlzPmG3jjmFDykq1Y+0u4UBh3mR9Gt8iAvhK8GdpL8jRoSMMzL0SC/sq7tR5aiyZpcQ4U9ebPIvc4LkaVOroDVkkWbuY45gbiflJsYNdsXIhsP3GB5qAKzcyXru1HVjKrGqBvjBFHMkJCeH4BSD+FHQCfHJ44QmrKpjLI1DuA4fOuVcobwRdQwoEqtjLAtyB3hhDlSXzesgWMdcpxXUFx31uyLizRHxOymupngWBm5ZVnsIKFCi/inep6J6ZrJoNWHyDutcS3/DQAw9y4IBX1uXrVnn3Vux6cTEoqkn9GPES6+yX8Y+vtOmSDjVemCcu1ZEXDsFE6KJ8fa4OVV9XeMi4oq58cyDP7pB/hvxirgiMJZ4A44SZlxXn9FOYM++PzWUtQxdek/KiJgByvtCeRwzAnUsd8o/wPVSwca/lcGzutdOWlunEqtquBTWn2TjZeXAtkBvv9llMIDTETmq8o8aWLDowIi2nufRbwrbMVgEWa1xjvtYqEPqCtH76HQHICKe625DsDLhsKpnhf7YBnU4BoRqr8FTliza57oLi01ZV1weBZYCFjdj0ORJPV86/7DHWKFFKgc8kO2Ae4ytWyZU/N3ZPaqLXr7n/zjprHUmDZ6RD32PxSe7Q8ugj9LnZaVfxVJaLatn6VT2dZF39dwmljVuTB0oz+8qyFqHhRB6tCdgfsH6SNrGse8kEcMuFguo3sjyLpFKX71MRNwuIq6R1lPpBH5HzyTBpbpa1q40jlQXAtW7+hhjHDm8+dwm2wFzMjs7HCcti+uuiNbad5YhlyqVA5bTW0cscl0j6NUmaUP0WaHyGpZzLU+NPVwDgyAfsrzcPcUqRzVzEh47Z7ArZbpg+OJTwUTMueoIVhq/Gn5vqFgJVVZ0r17TyijUOOhoTHbkoLxp3qPXQDgWNeYP5dbAK/N88XW3y/V31N3D8r0pSwa03u2prkZPnwLhl9MlYd33GYPuccns9CxSegSbcR8Wckx4TFotrZxTUsuL9rcuNdXWWCF5HNqulZvLJu33Dnl8avXn5vq43hCYeJxFalPeu+ToXz0HGSWYrHjHdcYkCQ2Jkpblrzlo6h22Kd5pHfcLwU4Ch46Q9nGTHb/jqJZUYFFy84j4qYj4nvKHjG8sGPl9jfFDwbnJM8ryT52w8JIw5h606xdFLHbzMCzBJgJLQvEKGUPDe2kM0OJvkzGAv1W6P/Jjk3ZQ/bD2H97xJyLijinS1f5V1vzupn2i7uZQrur7uF0QOMuJiDJa7URMwlSW1QoVikBFKLKiRuThw7ruYLoq6hSsHPGReUNaBTcROWroCDe+53jZajGYE6xQ6ZyXyEFh3a0wypF2g8P8A/LITixfWHf0f60nNE1qEoZM/LhuPCLLfOrOhnW5Zz2zomZbiECnd8+pEW1AbW+rto9qtRljbVsVWb30VYvZVe6lCVrWzaMOR+D/6Xv0jbqwWbUMlqHFPWWKxZb2clR75J6y0mgCPOneVXxokmPy22QiPwqeRaIBVhHFeqZqpTrpnSpTvJMO7xiKoZNgbKU+N3XfOA6VG3V6zoxBQFh9Z/5RfXbKqro8qZxreY8p+yFDQ5XylXPfy+Xn/jnWv7jsXk495m9CfVZcKngfsqwAbZ+PtJjiQDZZAIAC1qgbjU18j976xUxFiKB+Whp7aj30bHtrs85Ke1MoMO6LYP3DTOBOZ+DTq5C4Lo0A/xlyviKUdaTquvfUwI1wopNzHVZ/PSxtmyBrJJY6Jk22BC+YF1y3/nlHOiBuDw+MiFekgz0Cq048rdCExvVZbOCf+ktbEKoalPGxqwEBLZH4oRx/JiIulv5bm660t436PWhgPO6rREtdTG4yKS6jCjxdW+V80jNWjrOEyMKmryddd9X/B65ZLXjLykcWNJX/KtdXHdWyX3esOI7hhCyr2UltRFYwGThWeSf9Tl2ITPFOiAbNMSc9p+h1gE61phIQdd/Mr8yin+14RDLzhPzWNcepvJcxFJtjURur45ven2fhw+4EOwQED90tXfgUDNpjAbUuw/6nsuFZmXOxEqM9EKoyHvE7y9zo1tUloo5tCmDUQoh74w/LzihlikVdC/XZ0qOzroI6A6KHU3qoQLaSESMaTI6Lrj0JFbwGaK6LNQznbfJw0gE2Xbmok9AIFQHJOyg9R+uJdRMoZ70zlhjcFjZFlha2rDgO9FfSZ4/teTlwH5fu5CS09auFBtf9QkQ8KCKeXN5nG8ErvDO7AT1Qu+S9eWec41kM8Z67KlgVvXrSZF3/X4JFg+6mg/cyqhVPok/3O+lZJRQ1hh7V3+vP68R+0vWP+/+hFVXPsGziriJc3696b5DFp0f563lUlmPLvrLKO1WLLMzpnaqY7mHFrvMq/pEEpT4qIs6dhiPNycO+2hvqXFHqag+at7V9rah3/K8fn7uiuNxJI2xLxwyp/U/vRF3ePnUOolALgmEAbX2HFgJc8whfKSe1dS2sVaYS0c9PVxDtjs6ObVZyHZhwRP+9iMUZ9IgABBVWUK26qHA1zGWTgsSpfo+/4xp8WEUo5RJJzzUobCIm1RAQwVgqsYLRscgGgCvAXNA7UqaUAx0Ei/YPpA/dcNIbi/6e8n5T+sbR6LE8KtUG/0e9aHtn2SKk1h+/J8stAWFYAFgEkOP1HrkSrMJiSlSeCP913ShOQm2LuuIe+McSbIBFmXLchuvOpmgiXFcc1Im8JXUMqkJuFerEuqrwWdb212G40F6lXNft63rmFhPoMobvssp9qqVvzDiu353jOw2Fd0tksSatIin+Xp5Bi7LuSRTWxdSq5VrrYl3qogVq35J4ZsxnPGTsZf4ic8ATc0FPfc5hIV/LgjmX+Yv58On5nAhV3kNjeNUitbzX7auV+ixDzaN/U2baccVXGUMeh8Iw/9Ydm1mw7YmvThB0HByqCUYgio18bnQuBOFQjNaKpeBl5lYBcy22qBHBCFTEE2xqTRVarVw4GyECkLLkK07xrFZbNLhWIKJpgAxKdJhzZDAYjtab+v6oLriORCWWcho9juyshrEQ8nvyzxlaXLXaqw72WC9x2WCbAiH81SyMujW5DXR/8tixRd96oNTWJuWlweRH05pw47Qua9W+ikiZC6tOfsfR4hq9WEVkbZt1y28X3m0s+/hOQ/SOjLdYIhF3WNLk41wF3rptoyXLFozDuR53QeYRxuG7RsRVIhbpmtihrS4e23oflTlzw2vKlr/muKEo7clRbVzahK/SgGgmUpPh0vfzJVgUtlWW38S2xaqojZTtevKxkuAdXxXSOfBB8CBcJWiq1ZWCZoWAWEKkkkIG/1GlflCltSh0CVVWTRcvPqoSwojVuYF/LugZKasfz5UUomtTAUi5auuKe1AHCGFW8CSPphMg7HHmpx6Vp1T3ZfBBnGKVJu8tC5Y/j4hPFbeKuo01BwjQI1q/9aSn9qX60iII4S/rNYMg7GS+PGNMd+qYjm/qQ3K3Eotfr9P3eqIdOgkt5hvmDebg16b/7VM6jMdjkQWYlFEsBtAmNcPB3FC58pVnRdcQdHWujEeRVb6FdtqIuYhVoYbIhE1jRHQqdyEdjOfFPUDbFliWsBhSyAhTGm+1NkngtCxoCT7yo+GUTueXpYv7kWlAQmPbSEhhWdX3cgUgVQkBPI9cM6XNMrT1UC3cWEf5cF8WG9QfLgI6iYP6ogyxfiOilRlCzM2KqHIkF+Cvdlp1aqJRu6XdUzZYqVkA4MdKYJva2tzKyBizPTR+MGeSouinc35knlSO6NaL7N4ooEo7T5pj2M3E3Y84BlzyfqEEiLWc91elag4JVc2L2sWsFuBto3LlGXkuGfjIGMAcjZV1FkaRuYlVUMWqM8nSRMXzwfJ6FPxubQitt0k1CJD+CWshHUVbKTKpk9IJSyZCdpuuALo3IgexWsuFeucZ2RrCTQJ/4ZYrKJW76gP4Gc/B5ysr1KHqfRsBVMehAZB6RiyStqxlQISuX+tLAzOLMeqJJNLkKSaw7Tm5oAO1xbmVmTFmGjRHMS49N8d45gAF9GiOreyCcNV8UF35eFcJKeYX0m9x4AP5S9mp23THcCxDN0MZEYD/UyzGNkT0cZpJrmw1kxHa5t5pPCKX+abughtDZc4VidYqOKnwoz7qhMcFYq2L7sm1EalXLCfCCIlV8o0q2W5rsbwOPM+yk8J4J4Q/HRufyJoou9XgRZkoErFazWl3w4/KWH+zSSaBnmgFyikgby0J++vCZJPy09/WtlMt1vycRRsuMg/P4EEGE47oo8wkVOXHbYw5DKpQZQcGY4SEqha8oO815u4KVQzqe74qCItduVtkUJNSYW4yFm/K8N7DrAdzoGobzcksAPhgHCFF5L3mkI1mzmJ1GZq0l31thSpPFScRzL85NhGH7qOiSWVGX+c4017o3O1hx1Fnx+x/z3QJUE5AyncYtLbJwFb/tgpYCdkeC4xeSJTyzFiktW2iiUIWgE1ZVl+gwZmBBNFKsBz+aBxNiK8RFlf5ISndlawq2xy4jTFtqf1Z48/ZM0gGNzUF/g4tfruM3rlaJzXmKvsPp0NxUqMOOZhq3BtaTI/691TPswrLrLzaKZRhhOPVb5SCdWuacY5uAEexiVhaBVXa8CsdgC0Vzktmi+G402IEgUE1qntbjZN3IejsuDKlYTKo4dfEOxIY9eHcRqmokW76LvXvqzUV6iJkzsjqyaEW+FQjGJXug//btIxWoYpW7o3byc/m+dpk1UBIk4rkfYOLzcL/yBizMdVliHGHMYADUzCqME/t0vy+CTKuyBACpPojRuK4+c8sR/MX7UeuAWSSIPD5o1twr1gw98ZcTdQSMr1h+4BGThAQWQhIQ8VX0Hb6cWKEvydlFhHxOoZ1amT9w2+HznpcDjr5RuLDSsT+QyPiE3mcKY0TMUaUPoJ2Kl+b6qQ+N2Sl4Bkp38fm6SrDiWMqwQoEHCq4kLomcwAf/IMRrG/JSQwfWx29V7ekpqpXY0xb6jjz1Ij4wbL1P8UYNBfk/kSmmedFxJ3T33KfrMpToTKTLysLHwKyybaAa4lSh03q5jhXsarCkkDl3xxrygcRqRRWLU3SXEtHsnJ9Pjr2TUdrnnQ/Ko9rKAUTYrV1Hs5VkFhFgCKwlx3nVpGVDp8fvscvlyAyBCpilw/uBPz7qDPQx8IzyqrL9RHFn46IvxpkdNi6Y/eA4fYTlmgGRlJ0aRU6xSQxFJjy2wKdRU8bJkUZnwekaH1VRPz+4PAKW1uN2T0YZ+Tyw1btTVOgKTXVvgu1Kqr4nnmODC1kSoF9f/9eVMML3zM/oA2ulNkBKOPjDGBdmJtYrZZUCVREANusp8sUFRICvRqiRJTyuMFJIrUicUWeWLZjxvxtK1RGWHe1Lb2K9UzPikVOjZRyP0PHEy3ka0V50yE4UpWta6yBCNeaWmOVd5gKLULIU/vgTCel8tNioSfDflDLRlGySu3Gv6lHfLn4YPmnfEn3gsuHjghW4IV8iLdNrz6+bAFSfY73iTn1GdMWCVWO8STFkFJTVWNPa7h2nVOGC3Pam3bGKj3GRG37I1J5d044xPqncXhSy9+GLCufZePfsp/1orpEaveOYCtOD2Pe0Jg5CXMSq7WDYZHEskfeNHxGFeWsYJYeDX8Z6whNnpX8ZB9La+Q2UlhRlggQTn2SdXgMNR0XZV7LvQca8Lgvp5dx+scNM2iIEzUQ/jBp51gBCemXRiyOq7t2lvuU/WqZGFFfksVcE4y2b+hXfG6ZZUze1peUlGKy2Gx7sJ9CaNUBeR+Zwsq/CXq+Kep6KqZ4JxlFOJHqSQMXrZ5lqTFBQnkoTusYXY1PyxgjvHQ/XRMYz5hr2ZW7bZ4YNbc5YlWW9dO5jE16NsqboDWyzzA/T8o6YqwHWonhb/JDuW2J/ySFxNYzhSSBqolUjbbn13XgOdmGIZcopzBBz8FjiO6FKwKpqdYRq0JlTf3wUYaA1l91fZ5drgcMihzZ+qiIuNvMzoAeQvu8X7pLKKPCnFCwnw7T4HkpZ37OOdtMdvgpk7f1suV4Y5h8u6cwRb+pk9+yCeM4plo0b8KwDMe+o5kncjl7QY6N9Gn6d2+kGbRQl4jk37hB6aNdHQwdEri0xdoex/Tvmsua60moElfBSYKc6rfJXLdthmVT++lc+qysq9ePiKtnXU42P8xBrGolhAMvvnWXzkJAaGnVNpfKGgPP/M78gymfX/fSsa9jBoQ5IN9hnhtfVgapG0TEr+XRevx7SsvlScgdAOsv21BzHDCrIJPAYuDh52yfMfDjJsDzvz1PycJKrIlIi4l14Z7aHRnzlbLl96ew8OpeY5+PyXmuOYHFmHeqvztFua/TNpTyTs+qOljlPef6TsNnPw4Zd+ivuJrRh6eyKMoFgPsxbijRPTugWDn5itFJ/9b3jDdyL1pnTpIVVtfgXm9MocpCG9HEs6xz7TkwHGNrWVVDndB71rG9NxLU3JO2Rx1PtmDf9qSvDna+iLhaWiQRqbLi7So0NDoTnYjk8aS8mqJSdQ98TnEBOCmwaq7oPbBQM4gjWjmr+BER8Zj0t5xT4JUE6/Mz/dfdZxaRKzeAoRWRsqWNaKLUCVmsnPm8If1accWAdU854+8Y2DZB0b69JqNNz0vf9O97oWONCbZbl1ZBlUexjbKb8zvhOnaUgUNCle3/+5eUecv8RHtA/2O8oz/LqsZ8wwEpGEj4XosH2h5ilcBoRPV5ywNJ6KJBjnrXIRrHuDcR/3fNjCxzmgvWRYtlkHCtbhIqd801KovJLJtFw2AtJ583u3Jvmup0q22KVRU2552TDoHKYIU4ZeH3hPcgtRHJ2rEMTpkVgCAlGpTOgd5VZFmnLFnE8D6cWUzbefOE1oST0EDCIMPZ1PiDsktwUiaGKRYwGmTqV32vxaImC6WzkqWGrR4+ONQTAUpbhlUnBwlL2iPlMvZ9eT6eBZeg25VsCy3RdipWGvLmaoG0ygQqKxPl8Y58qF5ieix6Dk4y4mhg+SuvCu/PAgG/ZuIH+PvWVhyux3Ufl36HY+aj2nZXLXNZA28SEd+7RpmsCu3iCRHxuTV2gSgTxm5OHhz2WcH7Pii3/3X+vFx9Vi2LMciiJiMM8G60rT/J/JtyeTsKDDbEI5BaiyBP3I0UGMX1ZXmV6K6WQ9ABJ7QRDkEhqBW0+7MLVAtpFZ/UOe9V3Tjk6qDxqf6fXC707jr0RW3gqHazKTJWaGwkNztitUeb+zesMiD3QAMNDfg6pcFt63l6oIkW9wYm6tPkTXq9ozoCg9fbUijPcUt6E+ikssIgWj+Qnby3lWRVtBI+fcQiRZRyHu6qhVt+YpQ5FpNn5yTBRDqcVHpCzlhcapjEW7su0XawANUJsAVqCxyL+6HMudz6+akfrEyUDVYOjS0tJw+C726WPs6tF788Lws6DBZkLpmKp0fE7TP7iLYyW6FxmOOPyWbSEi0SMe5w6Af1oQWEFk4tkbFAOzDc6/0pxFnAfm1ws6MWG3LbELzH9fIQk2vlD7VAhtrHZXGkj+Jnf+sMBl2nrav8NJ4oFqbmnO41Pw+tpGonEqG8P4tlxB/linGGcZa/Y1cE/UBw06VS7DOugLIWKXWh2kG9X2vULtjx/P6I+MspDEdjVrKtkEX12zOAhmfYJ4uqoEIZCNkaQVRdeaLzdYmMJCfqrgqk46BD0lY4neTema6FSa5nxxxD7cQ3jlhkCUBE6HzuXgNhL7Rip8wZMHFvwF2HNDmvy5uu6iu3jsjU5MJE1YNaHwo+W/V9hsj6NDfWsYZWIaA5YmhVaYEmbPqztj57+pRqnJBA6PFOKjv6yybvNCwHzZtw3xwDGVcQrDo9rzWyfNP/OFDk4RGLgC4WrsD7qUypy+OMBvV3EVhYZcn3zA7UwyLioilG1ee5rvxQcSVgd4aI/9engWLufuJC7UEBaUBZyehCmsZn5HuRZ3wVsKqzM0B+72vmYlvpB3suXri2LNx8xb2DIOhJxOo6E0grWN2wUthHoaoGqcGKnJatrSrLoAGxPUOj2mbd9oTJE/eKc+bgNTe0FcPWK349DK4M9rsyuC4TYZrUsWxcPM8eZ4KpW3cnIevKul9FS6thZd3n0t/1eq5NqduN67yj3qtuMbZAC7u6xbzO863zN3onPUNLqnhb59mGVkgh6x+Bj0S/K9BUB5FozmmFFhKMXfiskxCeHKYIVfmZyurJ15Paf/1d0JiCaOXaZCRBlMoNkPkLAcbPMPYgyiRUdymQSu1bC3+suQhVjmRnxwJjxtPyQBxgTKV8+f364Wd8KBcMUq/O+QUrO/7C1JMWDD3atdpXXcjyPYsNuU51ZWpBo46MTx9+aCSB3xcf1WUwoLDC/ovcPqmr45ZoYEEgKbCqp4Vi29Ch2YJgVcdWe6/OuS6a2NnGYbuLwYjBZJf8qypqX/WsaNwwSBdz9gn8sYf+ay3R+LNrVu/eVJEqThIkY9BcMPUcBArWay3whhN6SzSe36GMI9SHtn+hVRtWf6du8FXHxxSXBgmuFmJRLkaMKWx7/1zEwgeSUxf5GcYd5s5Xpt88ectlad0l6sKIOtRxsBjrXpzvqXKVJXtZdouaEkzGKOqH47SZBwk+5t8Ix1UWD2OpbUvzLfe5SsTCJaHl2LCUqQcKvSQm7B4+NnNDFUhjZNtUQQo9oDxljj8EtCVBsIR8c1sN1i2QYGXn4E4Ri5M/GHBwDanWEE0ydcU6N4bjhNwxCL7C2oEflbaHejBczbfipK3LQ0ZlPsUc0X2iG7Br7yQrJP6B9Wx2Cf5WhglZASkfxlT8ejm6VDuErXeH1P+4Pu+IiwHByFgOEXVYcjlClpzhcg/YNVRH8vulPPG71YE9msdU9qtQd0tkQOA47Vul5RvBKq3RaqGv66jv8Nzy9yebU3em6LRCgx9W1TN3Fm5zgoGEFSJmfwKfWltXtQpm+x9L3r4FVR0F5ci2NIEMbKXIyjAnqrM7CfdxC+CYOqysWv1qMBNT9slVWTbgMXmwTYev2WsjFpaCnoK1F3NeJJjdpPWiWf0PP3hEHEKk0uJ+Gqv4St/mIJZnldiHVoJ4GXIRYO4iy8stIuKXIuIuOcbv6o4UaHzHSIGvP5ZqWUZbWKhl+KDsCIZE7GOdVkpC+QrX3YRNGC4suT67h92ZamKsnen82RmGL73P8K40HrZNFeHX4v11DUTDJ2cUaDQFGgQoV3ye1g2M6Y1WwUwApEci0A7/LP7Ns2vA6rF10wtNXNquI+MFPlScPreLgtWYuSLjxmlTiMjnsTUShIgq0kI9sWRaaTFXrYICxUiHhU88797auDM1jJVYOp8cEb9eUpm1FP+yUDMe4xaAyKc+qwW2xYJmiNrFZaYo1KnEKvBidLizdsqXOGfUYPEpxR2gZQfkWlhtCTraRnaHbcK7s81O0A/tqnUQSEsk4lis4J+FlZVTr5gcqDetfFsOYr3QQCi3HvzLSNf1wuISMOXYYsy+IssYKZ7OUXIVtxaQjDuMRQQ8PXSLJ0LJwlvTSe0qygBAui8yqWjeb113ArHPXPKitIpPdcIUYz8ZPboy9YRCqgNSVs0lL+bU4A7AqUD4lsoPaV20/Y8/D87vU5wLPTckVnHwlt9MjxVkKxRUQN2zdY4P2v3SR0snDfE7cxesKmNNKIwjCFZOGUOwnmGNAwCMMcthrGfXQgFGreM9uB4iB1cyxiPoJahWgXu32rbeFnJL4z0wTki49h7bZbAhtzsHNcgdAFrPjboeRsgz9S7oqcSqXgpRoQmudcHNHQ0IWAJf0shnlw7w0dIRtjnAbAOtVBloOX5wF9BATD8g8fOjcyLiFB+s44hW5U6sk4asmD0GnbHoWeqkSR3wPli5SbquLbxD6+fGtEJb88ybpKsCRY5vMtarT1Z/ee5FRDnuZJsaUg4ZGZE033MEN6fbTeV3qzEZI9Yji39sy93cIYjV0/Wu9KnEqioQc/EmnWzXQVxiWUZgYlmjAa2zglSDxEL7lZLv8lChTZF3dZcG2Zq6BTeOe+b52Y/N03wQrQhA6lpO9FUcbrsfDe8vv2z8p0l1gzWhtQXImENCopKFOIGM7F60SLUm/3j5NLI45ijl504oqvaRKlSpOxbvBNZq4T4VGnd/NyI+kvNIr0xEzGME/emEzm5MKVaZePFr2PYku20kWDm9Q7njxmwNyKqFSCV/a+sjEHcNCX4OmNi1spBjvFLDsG3DyVyXyyAH/o3fkU5wQrTSVqoI1ISmgXKb8CzaqiSal1zK1SJsjBkPGXSqFXRT5Acr0cqc9NTM7tHyPoeGfPkpT+YiDFLM0esapdZFYy5imaDuXnWqoGbmKIxwXZlKrAIFtmtiohfaEtDRdWNN9LgSkALJlqtTYHBgIaQAs13aelbdy9cIsccRvZxVj2glRysnlPBzWVuVQYBBSZ9eA9Kq1K1Fng//dNK0HPri1Jh1kRGD3KqaQ/V1k36leYNrIDQI9HzZjDOq7AqqLx11zoEGw5zaUyHjBdZVRKtOG2wN99GJW12ZWqxq5bFLYqIHNGqCrRAlzy4BNScNQPr/D5Zcaif9zb4jkaYjAHeNWn+0CzniI0452hCLx9XylBLy6JFDj20XnWXP9s4crKoaqDV48VwcxXfdCU64MmYfUb++bHm5FnNotQAyfmIBxF9+2wveXUfb/dQbLhv4qsKYndNWyIjBQuSvS77clmju4r27a8nuNyjIP8Yd4hRYceGY/O6I+L0VVrUauD4eEV8sieUPHZWLtsj3AYlWbasj/Mg9SLJs8rTeP32RELQIV+U71bae+lhdFNaf9eiDGrA0pvAsPB/uADoC8NAXqcasivoKmTX4QKvtZIkndmrwMX9O43SKh4p2yXSELPP0ttC8yC4s6RKhx9H2dUetK1OLVVYb5lSwoiFYX5UprY46Uk4N79OZjkKTvzm1E7LVUa17+wD1rkAs+iqDIO4fRHlibeG0EiLvscAiWmkXOllKbakKRPkY9bLEajWvgRGRTcJockTClOONMbuM+i35o6v7XIsFn8YBroXxgx2+Q9+ha4GMBfCBiPjnvOi2y5bYGNjplKFTTR50CgqKytMWhDkFGjIrXBL5EpE5FKwSFpjyESqHmE/1OCgfyoxUHawiWwzmc0O7EvQh3pUP70oC7ztkFoHbpZWeBSH+u+pnchNQW1Ofn2oA5Vl5NglvY8zJaBzjaHJcxlpuJddFMAnrsa56Xt4cuQGArKrbnI90b4xc0LINTc6UYpUOgqBQJKI5VawyoWM14yxmBo9h8mdOvuLnKruphMauQKckobX8PfcZ3lHpziRciTil7Vw+Iq4escjZ+rdLMglomwqm6vu0VQ4/OFtWyjYHb2N2BfUT0j0qYKcl6v9YVumjU40H+47G5n+Z0YvqWXa6jqd6eImrr24xOm7OsOKRxZSAmvemeKV+sKjyb9CBCuZUoU8ZYXFEsB0aEq6UgZKFvz1ztl4qra4sclgIEfWrbaqprCjcBwswPne3KW3YGLMapOTTIrPVQk+7UYwHn1ntMcyKSFPJ5bFVnW3COrncZ8dUYlV8rZxhb+vgN0OD0tFoT4uId2XCf8SGglV22ozfAdoQIoycs9rqOMR2pYAsTUL06y+nP+v3RcT1IuKPUrTi/8ZAKv/SHsFWolpsyLkKvfxljdlHlGO5ZX/VdjXb/4wT6pemHXMQqWKyIKieTCVWNUF9PX05sPQcoqg4CfwLddzmHSPiHumvhCBzcNq/RWKV9Bxseytw4JBh0aM8ivJ//oOIRa5GArI+lG1MIlV9s1d/1HUJCCP36l6s8o2ZCOWObokWkcw3pKyyWG2Hxrte4+k6zOlZ1mYqsQqaHDkiVBHO5tSBAoEhq9ebIxa5VMmr+Zh0gOeECCWDN6dAm2LAJWm+29Q3U4MolLLkFZn66tH5q1jylbS6lyVAdXShiPjuvO+U444xu4j6Y8++wpxjI4jZCXp2hCFS959NK1gPp/FdRNs7RHwSgIYV7KNpJaR+Xpd5Ndnmxn+pipBDRgcrfCKzKNTgIXMqNQof0cqhAveLiJtHLHY6tM3YC+4p95Xz9bqJMXuG5ste6Ya4PlZb5h1jZs/UYlWCQpHthw6TuIJfEKgcz1a3s+WriiC7b0T8fqYlIqdmTUl0qNB+X5zWgZ6+l/uCrM8ISI7hu2EexSd6WFfrFpQsq3uxLWXMBOBXCq3HN+YWUtydpVzfmNkypVgF+ccRgYgAQ3Qdog+bLE2sask9+/qIeGN+P7QQKh0Tp1A8NiJ+JQOKSGmi/LWHFLTCO7N1dboss3f69JVRyNLKIok2d68yEcrXtRVqlxpnztHqwsbsOVrQyadUtOqjmlfOmReeWgsYM4ptNVAEBwnw2fZmG/JQBKtSB/HOlD1J/l8aEZ9MwXDU6pm/U3oi/FnvVo5o/Y5cBGBphR7Wsbkg/8fT5KkrzzyAd+4FfQ4LKydgkSmgh1tODeICFljGmNX5+5IHtdVxmTUQFV9yOJQ52Owo2xCrsrawYnxDbmfv+/Gh8ktVpD8J7F+d571zTOhwUl+G0hNRZ4j8J0TEA1P0Y6Hl2FYGnF4+TnOAdyMzAsKcICHSrjgDwHrUVDi/WUR/jy16XZM2aow5GfUZ0vLp2E5oYYyoO3EXLzmYW1zbmC70SIuxCtrKwD8Tq84107LD9m6r1eO2kRhATCHGQUem4gZRo9fHCASVHdfl/GFSEf1ApiW6ZN6HEyvkaqCcersOQhWxz/s8PK3SlIEtAuujNvrunBB1cEDLSatOjPjIGWNWhzkSsYpBQoaIFv2TuZ85gsNDyDTD4R3GzJZtWFaFcr0R5U7Eu3KMaqt8F+Gd9PwMBvjkUsafj4jXRMSrIuJT5VhQiYWxyO9QJ1q9LTMGYGl9T96TrXLEHb/LIFfF664g/13aBu/DYuZhEfGWDEzb9UMSqL9t9kFBhgAWUMMT0sYsolZhW4tjY3YNjW2cMc8upHbfWgZaMa6S+/j6WThzGIuMWcq2Jw/5YiJYEXJXyehEWQZ3ofPU7VTKE98/3gsBQJouxCkWVaGjLlsIrRrdzcoYP2A+l4iIK0UsTi8iqIXnokz5HZX5LpQtgynPjq/jn+eZ92RN4Ge77u6ghP3QcgJaBxYBWHAu2viwDlmAJHpbWISMORQUTEpMw3kHY/emgVY1kPenIuJZjfu+MU3ZtlgFiacvZeqmy0Qs/GjY9iBtRxWD25rsqoWpbmsi+ChDbal8I4XpF/Ir/5YYAVleWyIra70PJzrxeUkKV04PYruHNCU8K+KEz1Dw1fKduqxVxqpvxBwR/7QB3uNFEYtgA8p8l4WqfGxZaLA4wycNAV7F69RwbwL1ahsaft+CXa43Y6ZGi1h25a6RY59Epowem0C/p09+b0RcMSLevuVxyJgjmYNYBa0Ssf7RYVhJXjoizlWyBTC59xB7xyHBxsDAh3/rK8+MpfJrEQuhjfUU4SGBChpQWm+nHoXuo2fkef44P2eKiPOnaL1YRJwtt9Z19C2Dlo7q1FeoiwX9uxVVECvbAf69DKIEnvHs5AMlzZnKs4VFehuo7cga/gvpe/uxnCgkxLfxfviskQNVC8dWlt6hRZX+bYxZDY2PLGarSG0hVOWGx3hE/79DxMKdbKq5yphRzEWsSgSpcxLljR8rJzZdMCLOnlY2AkAkrqCl9a9OrNXKpwh7LHw4uiNGyXn61fyw3V87uAKaphbWFQkeiWz+TZnyeUeKQaysnCh0gSxf/k15EwSDYMSdofowtizrZbDlT9niNkHQGCm6OJpXIhW2IeRaoLKjLbFgIJPDtXOxw9Y7lpMb5YJnShcHPRdbjFhWex9ZS78xxqyG5hXcyTCK4A6FUaFlELKsqzeOiGdkPIAzrJjZMSexKsEqEUpHJUUTPph0HhzB2RYm0AYXAQRVS79LWW75isVUW+VYg/TB0X1Z9HkVcusGTfUAcbcsKwDvgCWYz1vzxpQnZcyASDnzoZwRr3wQr3J5aAXPxgKAgRghTUovAn3qdvGuD5x1e//WEfHIiDhztjHaDW3tCukC8+MRCxeSqVwCZK0hwKJablqjNoil3xizGvQbxgJ2Gjk45mZlp6u6o42lWlW5voKbHxoRVy+H99jKambD3MSqqFZOTaJMdHOY7GQ5lbiekzg9juFzalta78GA9Tf52SY8lyy6VWzvGnXb/4wR8YiIuG1OBCx+EP/A72G1x1eb3QQELRkdKIOemTGU9guL+k93slrXIA5gN8IYszoyhLxrIFY32elS39c4y1iEgeDKEXHviHjUloNY9W4Wy+ZfaWmZ7EHdStfkX/1HJRxbfNV1j/o63N7vKSSmQIFZ1T9VfqMMYtv4qD3WZ9pFNAnwHj+crhcIVVnrJVSB32HRiIUVlwAsKAhWWfp7LChrv39MxOLIRRYrm0yAyxj6rLKdaYxZHe1KvDYXtRo7NhFysqxWdzfug2B9cIpWvu8x9pxEjfNoPR6ZHWbuYrUi4SprmyyFrb7qukd9ndqCWi24U6DyRSSd9DmprFb9/+F9dn0BIKsw74VbBdtq+KPip4r1FBFbJ4A6afB/WFw55ek5EfHEiDhD8VFr1VdlsaWsHxQRtyzP1npyGFpI2M6E1vcxZl9R8DGp+zhAh76ziQvAUXBdxi3iQkhjxZjV2j/2JOTyxU4UrmcaH41pNgGazZDVuCaJr+K4WjznMNG3WiDsE9SdBnxOEsMS8kvlZDYsIstcMaq7AAKXCQIL7F3Tnxg/VlmaJYbXaQOylHMtfJERw1hREMgIaE2CLdH78u74R+OPDJtYhYw5NBRQRWaUXj78GlvYYSEzyMszYwzjRd0J6oXSP54nRTkLdhbu8ts1B04ra41ZHwkFOqWisTl5SoFNOmJUVkjYxvaMORoFRFGHd8mI2qumEKTejks1I0Eni6fSjmGJvXBEvCIifjt9WuW6wVctbE5yX9H11H6ulr6xiGEJVVm0W48HEqVcF587TuPpIYqN2Wc0hrwyj5nG+tl6wVf7KmMPuc5fnWOQDmdpPT6ADDEs0i+f6QrJCU52gj9I4cz7t8yAYHaQHo3PrIZWsnRS6oHEzPeMiBem2PlAxOJDCid+dq+IuFxxfJclz2yPuu1PTuCXRsSTMg0U1tFV6khitQaW0R50eAO+rDfNNvHiiLhhuhjI2rqKywX3IKn4b6VbAgnAmZCwmMiyC61Tg9WsBlhWZSVpPdEas89o2580iS/IPquMKdpl2XQRqL/nXuzwsJD9noh4Y0RctxzZ3Uo0cj9ZUxnLbp7ilDR6ysbzQ7mwJluKBeuBYwvddtAkTgf8sYi4XURcMyK+5YjH4dhUBAudmIhxfIpYZcNUaY7MN1Pr8Cci4rERiy0s6ogBf9W+Vf06NSlVKwdwTYTlTSLiJyPiI3mULz5sHKLx9fwdWea5N1v95NDFjQArCdYKJiEFeS17vnXcC46DCZV78vxYScBC1ZjxyHf1uRHxc5kbu6YlbNGv1P+5rsYKDo/5vcwN/bA8RVDzjuIcVqUujJW/nOPA8e1XUCljhYxofE8ucOa820TEywaZYswBseqEatohkUM+00dngAtb/XT8uloeihhgALleRFwrjx+9T+YonTKR/KFTLeL4VD0kJw/qFWtlPbSiFeqnsoZeIo/RvU7egNO+sLqo/bDoITirik8mB3LasoUoUdtigjsOlRXBIWQ5gGV5io0xx6NgI9K/PTMFHtvz8oWH49yNxiJXI+0QsbPHvMOcxQ4N99Y9q1V3OKZoDOLZdEoikC/9jhFxt4iFYOU+/O7ww334XVyhmO8en/fd1JJsdgy7AUyLhCoWOKLEsagiHuiQssYhTKo/oiLIJViUUuRnIuIPtxS1eahoMpB/FQLsHll3DLba1mrdrzQBMDEh9rgXbYatOr5HnJIvFVcEPghVrCP8n7bUgMXOlFvxEqa0dU1sxpj10M7Lr0fEX+RR5HIjg9ZuPCBfesYSUuth2cU97Wcj4iJ5z+qSNAy+lZsSz4nA5Bj1++fuEMIXocoiXGNmdZ2SQNffPi5i8ZHPbiuXBLMD2LI6HRKqdE628LGOyXF91WhL+fnQiflbfFgJwPnRPP3JLgF90WSAQGXrihW/BloJWeVYbY3urQFaW3XKj8j9lZsV6pabtusUbNXboqqJk3b99xHxvNaFYcwBIvHGDsnDUzjSz3ulmJLrgcYSFr5wsYh4Wh7yQeAkn/dlACXPxkmP9H1EJUd4M+cxV+F7ilhl3ASup90XjVkaO0CZD2RFRTDfPRfkd8hDgjznHQgWq9OgrRAi/Dl/WUJ1VZE6hOvxtwhWBg58WDkyE+Hk7ZF+YEnAN5XtMCYIyr+u7ltuww2p19Ykoq91UK9JtWWJqT9r7Zda4do8UxXub0orSq+UO8YcEhKsBFuSI5njUSUiW1ODt+jXcnHS/Tiem5gLPqCMI7Ku0ufZzakwbvL32kHUGKV5S2OaRGt1I+D6uDwRI3DWiLhFRPzVlk/bMhPRervSLEdWr9un0GGFuK5QrXANrsWAdaccLFyn/SBoCcsAaMCWjxX0tFjq2hrcofo11+/1f8Of9XxGiVF91alcj+xXHcYcHBoHGH84GvUbKdbkStZjMVoDPyWWWaRLeMotSQtVua7pd3g2nlfBp3X3adm4Jeq76L4K2MRKS6YCjoiVZbnHu5uZYGHTHzoQK0JWgvjq0OlaCFUhB/v7ZYSogmdMe9jqukFufyFcZUEwp1hUNakpzQz+be/pmMjcmENEfucfTnck7e5MsatWF+fawpd70VAsSljr91ZJ5XcUeje5wiF8if0gywgWZs17Fqx7isVqfzSQkJrjTB2OylMnJqiG8+fBjud9oFzfkYMjvlms8h3dfiqK+KVcvhQRj/DRqsZ0QYL11/K0KTLKKEJ/SqZasA+NMIw1BJhiNHh+RDygBJhZ1+whrtS+yIcPkUO+y97bxCRvxtJa/X5MOxgw2d5W3j8GS5W3OaV9ayvwVzIXrPqAMaYd6mv0L06j+3RmBRmKut5US2tPqvVYyFiAG8KvZqaA6o5k9giL1b6o45Dy49wdrUwaMEhbRAJ4CQbTHqUOe0laWJWwXwuE6lN6SNAGsexg4SGlGoGEvTIjGGNOWRwyx3CM8c0y8wZ9Tv6r+4TG1Xo0tIw/ynFNpoDfj4gz2mCzf1is9kXle6GIReRkT4sn1+YeF8xXsu9OPyRYOdmFE6WIUFUO1EOIetfiqAZ9YdEh3+sX0tKDtWOqLUJjDhX5h5M+igBejU3DuWYf5oNqCNDYo8wjvB87XWQm4GQ/Tn2UL63ZAyxWpwER2XN7vrobcC9w3fZFk8Krc4D82+LDug8Tw3EMJwq1N8qErBSkk1EycWNMXyRYOY70Ljn2464kH9Z9XjRKwCoVFjleOVr6l8tO5r6PxweBBU1f1ElaRv+fBNuw0NM/1pyCBOtbIhZHn37swIKutCUnX16OZCQ6l4nDgWfGTIcE67Mj4s4pWLXbcwgox+u3R8RHI+KeEx4rbSbAYrUvEow6s30Kav5P0x9NEu/PHLpvzpNbdARh3SrfJ3SiFu/HAokTdZ6Uk+SU7d0YcwoaizhdiuNQsazuu2CV1RjDEG5I78wTHT+ZltUeR9CaLWCx2hcJla+lFU7+Na2Roz2DFfcCd9JpoOwpd+r283lAA+lkOGpQE8WyCN1dsnwPt9HkdsJX3vNBEfGLDqgyZusopdUzM+jqH3MxiQ/5kF0PBq2GAMZasrRwkuPn7Ia0f1is9kWd6c8j4u86+5FSl5zDzooSdkkM7QPKwIBV8T4RcfM8PACr4zKfsV3pe3VCU2CVjktku5/DKB6akwOi3O3OmO2hxTM+46+IiGukexL5SBmbhoFX6q/DBelc4XmVZUTjDSmsnh4RN46IL5exyOwRuzJh7ioSMB/PnJO9RKQGHFaUH/GJQVtDEwH96rfzKEB8OBGs1Y9TE8MuCDsdFay2y9YiEx+LLyaHR9uKYczskB85p+5dLSJ+N8chLJCIVok++Z3vwlikZ5abEePqf8+gsjvk0bN1vDJ7hMVqX9S5mOBf2fFWGmiITMfq5fyW24O60FYcixSOZ71drvjZMqfPsSW3a7lwmSCYAJkg3h4RV42Il+b72KJqzPygzzIXkKnkphFxjxR0jEP0WcYhpXeau1iVqxvvxGIf0f2BiPjhiHhKeQ+7v+0pFqv9UVT0c3JbuPX5zdqmxdJFInZwJPb2kR8rC5VnRcT351YVuQAJBKDv7ULybgZ/PohUvnJSzDUz4tbpqYyZN/KXp+8+PiKuEhGvyf6sI1p3wXdV7g1s+TOGcpTzFSMWlmN2rWQhNnuKxWp/ZEH769wyRay2jJbmWtQjQT0E+FhAzAe5BVAnHIfIVpUskhKA/J+25YaTxrLApnV8zE6ajDTQayGliYGfY8HAEsOpVGwnPjAPQZhyu21YDj3oeY8e167X7HF9oWv3vMfU9H6X3tcfi/o/Yw3WSNLscYDAJ3LhrEDQal2t32tcaPleQ6PN8N7yj69+qQhVhPaVI+IBEfHPDbKPtHynudLzHXte+5tgRWL6I3eA34yIa6dgUVqRTdA13pppgyxU54eEnxaG70lfTywcJND/0YhFbkDA/0qLG0Xc1xOxtBUGy06oOWorr0bvD1HbVJ5CXReBCn8aEb8RsTheFtTGptxu4148n7Y1W6Jr9xp0df1h+W6CxEctl17oubUL0LKcuNaULiQSSHonGQ1avpP65lF9cVvUcYh2Q7aAl+cYxCL6HPlgWC0pD/nYq79Xw9ZQaJ5E9dHX99UNqo5lKjfaG/fWOEQu68fmcaqgzDrrjEPcg7qXoWedayxDhii1rzmh8bMltY23NMAtxWJ1GlSpnK5x64h4bURcJLeBqYOxg6U6GytiMg1wzW/YV3XWaECUj9ifRCw+l42IG6ZP2XnyDahfBmsFSdT2UcXsGDTZ6DlkueDf3It2WMcDIok5Tva3SnJtiYupoZ0zcRHY1QtNimP74klQpt+Rz4/7Rw+4PpxkQV8HFlKUvRZUrcFaNtWhKRqHv63zOwHvNUfU/6lT0hw+LN3HbpvzyAXKQ2vHR4xdIFPetU1q/ODeErxaLGtO4+e1TRCH8fyyWK7j1rpw/+F41wrVe6/+sg64e/DOtPte6DCibrQemM3x0GAQIBdOEXDpYllQBz4OrY6pN37/zzKXHid26NpmN5DFQhPo2dOf7CYR8QMR/3psrgZx4PujxKr6crV6VAscVGut/i2BSrDFZzLdDUKV5Nr6HVl3p7YW6V1OGxEXLSnAWo1beh+uh5vOF8ok2gqE2CVSkKk+NhWVw+uwCGYMaA3lcv6I+M7WFy7wLh/OXYUp4J3OFxFn6CTuVTdkZfmnKV5oAyiL6s5zpjzY5FYRcfkibpizWNBqHKhz1VFtefjzursji6aQJVf9+osZkMxCmV1DMRwzx6LxBCFJn1yW/3pT9N4EtX1204s14qwRca7O7Z2UmcTNmD2CDgdnjojnFrEqM71OPlJgS93q05YZHeKFEXG2vJauaXYPJoDhDscFIxYTxlMj4isDn1ZZK/SVNkEGCFwI9JXv+SjrwPBvJID5nTdFxL0j4kcGK28tiIwx+43EYuUKEfHzEfHeHFeWjTuMH7gN6CvjD2OOxh/9m6/8Hp/qn1+vyTiHawLjHuKq4vnNNLNQmHFUKyipjdjGRyxoK/IoWN2+PiKel3nzwBbV/aCmkKk+VCxqvisiLpVR+LgKnDEiTpPikq2do9oNkwETxNfTyvPVTKH1tnRBYPWPFaP6G8ldQBPJHJAFqCc9o4l7T7ayuPdA7bInU2cvmeKderanXqhc6rMzvpwlxx9Oh2IhzfiDFXadrW7ELIfX/E1a4lgsE7zJrsaXyov1HIemGE969smxTPG+3dt7q+00Mx4NDAzU+LJdMqM0rxQR3x0Rp89L/kNEfCpi4WBOJOQHMwpSuVRbOYeb+UDb0JbbsvplWxYBe7r0h0S46uAB4G8QoGxD4svM9gz+aUwGy4QBll0NrlNv9Rtj5oe2+oeBM4xL54xYuC0hYrGCnjvFK64VCFjGE0QpFlXmLxbFZKpBoGJB5SvilKNgK9rNmTLozhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOm4v8DpYybgvSwRTYAAAAASUVORK5CYII=', 'PNG', M, PH - 9 - 0.95 - LH * 0.52, LW, LH, 'stitch-logo', 'FAST');
              doc.text('-  Course Analytics', M + LW + 1.5, PH - 9);
            } catch (e) {
              doc.text('Stittch  -  Course Analytics', M, PH - 9);
            }
            doc.text('Page ' + i + ' of ' + pages, PW - M, PH - 9, { align: 'right' });
          }
          const slug = txt(c.title || 'course').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'course';
          doc.save('course-analytics-' + slug + '-' + new Date().toISOString().slice(0, 10) + '.pdf');
        }

        async function postCourseInsertRemote(course){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { data } = await sb.auth.getUser();
            const user = data && data.user;
            const { error } = await sb.from(COURSES_TABLE).upsert({
              id: course.id,
              data: Object.assign({}, course, { createdBy: undefined }),
              created_by: course.createdBy || (user ? user.id : null),
            }, { onConflict: 'id' });
            if (error) console.warn('Course did not sync to Supabase (see courses table SQL comment above):', error);
            return !error;
          } catch (e) { console.warn('Course sync threw an error:', e); return false; }
        }

        // Stittch Academy's own reading courses: their lessons, quizzes and covers are in course-library.js, so the database
        // only keeps a short row for each (who enrolled, how far they are). The row stays marked as archived so a copy of
        // the app without that file does not list an empty course. Once a course is edited in the app, its full copy is saved
        // in the row and that copy is used instead.
        let courseLibraryLoading = null;
        function courseLibraryReady(){
          if (window.STITTCH_LIBRARY) return Promise.resolve();
          if (!courseLibraryLoading) courseLibraryLoading = new Promise(done => {
            const e = document.createElement('script'); e.src = 'course-library.js?v=20261228t1'; e.async = true;
            e.onload = () => { const f = document.fonts && document.fonts.load ? document.fonts.load('400 68px Gendy').catch(() => {}) : null; Promise.race([f, new Promise(r => setTimeout(r, 1500))]).then(() => done()); }; e.onerror = () => { courseLibraryLoading = null; e.remove(); done(); };
            document.head.appendChild(e);
          });
          return courseLibraryLoading;
        }
        // The Academy courses' covers are drawn from their titles the first time one is shown, so they cost nothing to load
        const libraryCovers = {};
        function libraryCover(key){
          const lib = window.STITTCH_LIBRARY && window.STITTCH_LIBRARY[key];
          if (!libraryCovers[key] && lib) try { libraryCovers[key] = drawCourseTitleCover(lib.title, lib.cover).toDataURL('image/jpeg', .88); } catch (e) { return ''; }
          return libraryCovers[key] || '';
        }
        function lazyCourseCover(o, prop, key){
          Object.defineProperty(o, prop, { configurable: true, enumerable: true, get(){ return libraryCover(key); }, set(v){ Object.defineProperty(o, prop, { value: v, writable: true, configurable: true, enumerable: true }); } });
          return o;
        }
        function courseFromRow(row){
          const d = row && row.data;
          if (!d || typeof d !== 'object') return null;
          const lib = d.lib && !(d.modules || []).length && window.STITTCH_LIBRARY && window.STITTCH_LIBRARY[d.lib];
          const out = Object.assign({}, lib || {}, d, lib ? { archived: false, modules: JSON.parse(JSON.stringify(lib.modules)) } : { modules: d.modules || [] }, { id: row.id, createdBy: row.created_by || null });
          if (lib && lib.cover) { delete out.cover; if (!d.photo) lazyCourseCover(out, 'photo', d.lib); }
          return out;
        }

        async function loadCoursesRemote(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data, error } = await sb.from(COURSES_TABLE).select('*');
            if (!error && (data || []).some(r => r.data && r.data.lib && !(r.data.modules || []).length)) await courseLibraryReady();
            if (error) { console.warn('Loading courses from Supabase failed (see courses table SQL comment above):', error); return; }
            if (!data) return;
            allCourses = data
              .map(courseFromRow)
              .filter(Boolean);
          } catch (e) { console.warn('Loading courses threw an error:', e); }
        }

        let coursesChannel = null;
        let coursesSubscribedForUserId = null;
        async function subscribeToCoursesRealtime(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (coursesChannel && coursesSubscribedForUserId === myId) return;
          if (coursesChannel) { try { sb.removeChannel(coursesChannel); } catch (e) {  } coursesChannel = null; }
          coursesSubscribedForUserId = myId;
          coursesChannel = sb.channel('courses-catalog')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: COURSES_TABLE }, (payload) => applyRemoteCourseChange(payload))
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: COURSES_TABLE }, (payload) => applyRemoteCourseChange(payload))
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: COURSES_TABLE }, (payload) => applyRemoteCourseChange(payload))
            .subscribe();
        }

        let coursesPollInterval = null;
        // ---- Realtime course sync + course deletion ----
        function startCoursesPolling(){
          if (coursesPollInterval) return;
          coursesPollInterval = setInterval(async () => {
            if (document.hidden) return;
            const sb = getSupabaseClient();
            if (!sb) return;
            const before = JSON.stringify(allCourses.map(c => [c.id, c.archived ? 1 : 0, (c.announcements || []).length, JSON.stringify(c.modules)]));
            await loadCoursesRemote();
            const after = JSON.stringify(allCourses.map(c => [c.id, c.archived ? 1 : 0, (c.announcements || []).length, JSON.stringify(c.modules)]));
            if (before === after) return;
            refreshCourseSurfaces();
          }, 20000);
        }

        function applyRemoteCourseChange(payload){
          const row = payload.eventType === 'DELETE' ? payload.old : payload.new;
          if (!row || !row.id) return;
          if (payload.eventType === 'DELETE') {
            allCourses = allCourses.filter(c => c.id !== row.id);
          } else {
            const incoming = courseFromRow(row);
            if (!incoming) return;
            const idx = allCourses.findIndex(c => c.id === row.id);
            if (idx === -1) allCourses.unshift(incoming); else allCourses[idx] = incoming;
          }
          refreshCourseSurfaces(row.id);
        }

        // Repaints every place a course can show, so a deleted course disappears everywhere at once
        function refreshCourseSurfaces(changedId){
          try {
            if (typeof currentTab !== 'undefined' && currentTab === 2 && typeof classroomAreaTab !== 'undefined' && classroomAreaTab === 'courses') {
              if (typeof renderStudy === 'function') renderStudy();
            }
            if (typeof repaintJobsIfVisible === 'function') repaintJobsIfVisible();
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'courseDetail' && currentCourseId && (!changedId || currentCourseId === changedId)) {
              const c = allCourses.find(x => x.id === currentCourseId);
              const gone = !c || (c.archived && !enrolledCourseIds.includes(c.id));
              if (gone) { if (typeof closeOverlay === 'function') closeOverlay(); }
              else { const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseDetailHTML(); }
            }
          } catch (e) { console.warn('Refreshing course surfaces failed:', e); }
        }

        async function deleteCourseRemote(id){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(COURSES_TABLE).delete().eq('id', id);
            return !error;
          } catch (e) { return false; }
        }

        // Soft-deletes a course: it disappears from the catalog for everyone who isn't enrolled,
        // but students who already enrolled keep full access to it in their courses
        function archiveCourse(courseId){
          const c = allCourses.find(x => x.id === courseId);
          if (!c) return;
          c.archived = true;
          postCourseInsertRemote(c);
        }

        // archive or bring back a course, owners only
        function toggleCourseArchive(courseId){
          const c = allCourses.find(x => x.id === courseId);
          if (!c || !canManageCourse(courseId)) return;
          const back = !!c.archived;
          openAppConfirmModal(
            `${back ? 'Restore' : 'Archive'} "${c.title}"?`,
            back ? 'People will be able to find and join it again.' : 'No one new can join. People already enrolled keep their access.',
            back ? 'Restore' : 'Archive',
            function(){
              c.archived = !back;
              postCourseInsertRemote(c);
              if (currentCourseId === courseId) closeOverlay();
              renderStudy();
              refreshCourseSurfaces(courseId);
              queueSaveUserState();
            }
          );
        }

        function deleteCourse(courseId){
          if (!canManageCourse(courseId)) return;
          const c = allCourses.find(x => x.id === courseId);
          if (!c) return;
          const hasEnrollees = Object.keys(courseEnrollments || {}).some(id => id === courseId) || enrolledCourseIds.includes(courseId);
          openAppConfirmModal(
            `Delete "${c.title}"?`,
            hasEnrollees
              ? "This removes it from the catalog so no one new can find or enroll in it. Anyone already enrolled keeps their access and progress."
              : "This removes it for everyone and can't be undone.",
            'Delete',
            function(){
              archiveCourse(courseId);
              // The Career Space listing that points at this course goes with it
              try {
                const linked = (jobsData.courses || []).filter(x => x.courseId === courseId);
                linked.forEach(x => { if (typeof deleteOpportunityRemote === 'function') deleteOpportunityRemote(x.id); if (typeof removeJobLocally === 'function') removeJobLocally(x.id); });
              } catch (e) {}
              if (currentCourseId === courseId) closeOverlay();
              renderStudy();
              refreshCourseSurfaces(courseId);
              queueSaveUserState();
            }
          );
        }

        // ---- New course form markup ----
        function newCourseHTML(){
          const d = newCourseDraft;
          const isEditing = !!newCourseEditingId;
          const step = newCourseStep;
          const stepLabels = ['The basics', 'About the course', 'Content', 'Review & publish'];
          const isLast = step === 4;
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
            <div class="flex-shrink-0 w-full">
              <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb">${(isEditing ? courseDeskCrumb(newCourseEditingId, 'Edit course') : [['Courses', 'closeOverlay()'], ['Create course']]).map((x, i, a) => (i === a.length - 1 || !x[1]) ? `<b>${x[0]}</b>` : `<button type=\"button\" onclick=\"${x[1]}\">${x[0]}</button>`).join('<i>|</i>')}</div></div>
              ${wizTopHTML('overlayGoBack()', step, 4)}
              <div class="max-w-2xl mx-auto px-5 pb-2">
                <div class="text-[11px] font-bold uppercase tracking-wide text-gray-400" style="margin-top:14px;">Step ${step} of 4: ${stepLabels[step - 1]}</div>
              </div>
            </div>
            <div class="flex-1 overflow-y-auto cx-form">
            <div class="px-5" style="padding-top:12px;padding-bottom:110px;">
              ${step === 1 ? `
              ${(() => {
                const ph = courseIsRealCover(d.photo) ? d.photo : '';
                return '<div class="mb-4"><label class="text-xs font-bold uppercase tracking-wide mb-1 block" style="color:#9ca3af;">Course cover picture</label>' +
                  '<div class="relative rounded-2xl overflow-hidden mb-3" style="' + (ph ? 'aspect-ratio:16/9;max-width:400px;' : 'height:128px;border:1.5px dashed #d1d5db;background:rgba(10,37,64,.03);') + '">' +
                  (ph ? '<img src="' + ph + '" class="w-full h-full object-cover" alt=""><button type="button" onclick="clearCourseCover()" aria-label="Remove" class="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-white" style="background:rgba(0,0,0,0.5);font-size:16px;line-height:1;">&times;</button>'
                      : '<div class="w-full h-full flex items-center justify-center text-center px-6" style="font-size:13px;font-weight:600;color:#9ca3af;">Students see this first when there is no welcome video.</div>') +
                  '</div><button type="button" onclick="triggerCoursePhotoUpload()" class="flex items-center justify-center gap-2 w-full" style="height:42px;border-radius:21px;font-size:14px;font-weight:700;color:var(--cx-fg,#0a2540);background:var(--cx-field,rgba(10,37,64,.06));">' +
                  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>' + (ph ? 'Change picture' : 'Upload a picture') + '</button>' +
                  '<div style="font-size:13px;color:#6b7280;margin:14px 0 8px;">Or let us make one from your title. Pick a colour.</div><div style="display:flex;gap:10px;flex-wrap:wrap;">' +
                  COURSE_COVER_COLS.map(function(x, i){ return '<button type="button" onclick="makeCourseTitleCover(' + i + ')" aria-label="' + x[2] + ' cover" style="width:44px;height:44px;border-radius:14px;background:' + x[0] + '!important;border:0!important;box-shadow:' + (ph && d.coverMade === i ? '0 0 0 2px #fff,0 0 0 4px #1e90ff' : 'none') + ';"></button>'; }).join('') + '</div>' +
                  (window.__courseWelcomeErr && !courseDraftHasFace(d) ? '<div class="text-xs" style="margin-top:8px;color:#ef4444;">Add a cover picture here, or a welcome video below.</div>' : '') + '</div>';
              })()}
              ${(() => {
                const wv = d.welcomeVideo;
                return `
                <div class="mb-4">
                  <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Welcome video <span style="text-transform:none;font-weight:500;">(optional)</span></label>
                  <input type="file" id="course-welcome-input" accept="video/*" class="hidden" onchange="handleCourseWelcomeSelected(event)">
                  ${wv && wv.url ? `
                    <div class="relative rounded-2xl overflow-hidden bg-black" style="aspect-ratio:16/9;">
                      <video src="${escapeHtml(wv.url)}#t=1" data-thumb="1" class="w-full h-full object-cover" controls controlsList="nodownload noplaybackrate" playsinline preload="metadata"></video>
                      ${wv.uploading ? `<div class="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 text-white text-xs font-semibold"><span class="cx-btn-spin"></span>Uploading...</div>` : ''}
                      <button onclick="removeCourseWelcomeVideo()" aria-label="Remove welcome video" class="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">${IconBold('close','w-4 h-4')}</button>
                    </div>` : `
                    <button onclick="document.getElementById('course-welcome-input').click()" class="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-semibold text-sm border border-dashed text-gray-500" style="border-color:#d1d5db;">
                      ${Icon('video','w-4 h-4')} Upload a welcome video
                    </button>`}
                </div>`;
              })()}
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Course Title</label>
                <input type="text" value="${escapeHtml(d.title)}" oninput="updateNewCourseField('title', this.value)" placeholder="e.g. Data Analysis with R" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Course Type</label>
                <div class="flex gap-2">
                  ${courseDeliveryTypes.map(t => `
                    <button onclick="setNewCourseDeliveryType('${t.key}')" class="flex-1 px-4 py-2.5 rounded-2xl text-sm font-semibold outline-pill ${d.deliveryType===t.key ? 'is-selected' : ''}">${t.label}</button>
                  `).join('')}
                </div>
                <div class="text-xs text-gray-400" style="margin-top:3px;">${courseDeliveryTypes.find(t => t.key === d.deliveryType) ? courseDeliveryTypes.find(t => t.key === d.deliveryType).description : ''}</div>
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Price <span class="normal-case font-medium text-gray-400">(leave empty for free)</span></label>
                <div class="flex gap-2">
                  <input type="number" min="0" step="1" inputmode="numeric" value="${escapeHtml(d.price || '')}" oninput="updateNewCourseField('price', this.value)" placeholder="0" style="min-width:0;" class="border border-gray-200 flex-1 bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
                  <select onchange="updateNewCourseField('currency', this.value)" style="width:96px;flex:0 0 96px;min-width:0;max-width:34%;" class="border border-gray-200 bg-gray-100 rounded-2xl px-3 py-3 text-sm">
                    ${['GHS','NGN','USD','ZAR','KES'].map(cu => `<option value="${cu}" ${(d.currency || 'GHS') === cu ? 'selected' : ''}>${cu}</option>`).join('')}
                  </select>
                </div>
                <div class="text-xs text-gray-400" style="margin-top:3px;">Stittch keeps ${PAID_SELLER_SHARE_PCT}% of each sale.</div>
              </div>
            `: ''}
              ${step === 2 ? `
              <div class="mb-5">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Description</label>
                ${richTextToolbarHTML('formatNewCourseDesc')}
                <textarea id="new-course-desc" data-autogrow oninput="updateNewCourseField('description', this.value)" placeholder="What will students learn in this course?" rows="3" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none resize-none" style="overflow:hidden;">${escapeHtml(d.description)}</textarea>
              </div>

              <div class="mb-5">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">What students will learn <span class="normal-case font-medium text-gray-400">(optional)</span></label>
                ${(d.learn || []).map((t, li) => `
                  <div class="flex items-center gap-2 mb-2">
                    <input type="text" value="${escapeHtml(t)}" oninput="updateCourseLearnPoint(${li}, this.value)" placeholder="e.g. Run and read a regression" class="border border-gray-200 flex-1 min-w-0 bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
                    <button onclick="removeCourseLearnPoint(${li})" class="text-red-500 flex-shrink-0" aria-label="Remove">${Icon('close','w-4 h-4')}</button>
                  </div>`).join('')}
                <button onclick="addCourseLearnPoint()" class="w-full flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500">${Icon('plus','w-3.5 h-3.5')} Add a point</button>
              </div>
              <div class="mb-4">
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Who it is for <span class="normal-case font-medium text-gray-400">(optional)</span></label>
                <input type="text" value="${escapeHtml(d.audience || '')}" oninput="updateNewCourseField('audience', this.value)" placeholder="e.g. Second-year economics students" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>
            `: ''}
              ${step === 3 ? `
              <div class="flex items-center justify-between" style="margin:2px 0 6px;"><div class="text-xs font-bold uppercase tracking-wide text-gray-400">Add to your course</div>
                <button type="button" onclick="openCourseAddSheet('${DRAFT_COURSE_ID}')" class="cc-add-btn"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Add</button></div>
              <div style="margin-top:14px;">
              ${d.modules.length ? d.modules.map((m, mi) => courseDraftModuleHTML(m, mi)).join('') : `
                <div class="bg-white rounded-3xl shadow-sm text-center" style="padding:28px 20px;margin-bottom:14px;"><div class="text-sm font-semibold text-gray-700">No content yet</div><div class="text-xs text-gray-400" style="margin-top:4px;">Start with a module, then add parts inside it.</div></div>`}
              </div>

              ${(d.resources || []).map((r, ri) => courseDraftResourceHTML(r, ri)).join('')}
              <div class="bg-white rounded-3xl shadow-sm mb-6" style="padding:4px 16px;">
                <button onclick="openCourseAddResource('${DRAFT_COURSE_ID}')" class="w-full flex items-center justify-between text-left text-sm text-gray-700" style="padding:14px 0;"><span>Resources <span class="text-gray-400">(optional video and audio)</span></span>${Icon('plus','w-4 h-4')}</button>
              </div>

            `: ''}
              ${step === 4 ? (() => {
                const parts = d.modules.reduce((n, m) => n + (m.items || []).length, 0);
                const row = (ok, text, goStep, first) => `<div class="flex items-center gap-3" style="padding:13px 0;${first ? '' : 'border-top:1px solid rgba(128,128,128,0.15);'}">${ok ? `<span class="flex items-center justify-center flex-shrink-0" style="width:22px;height:22px;border-radius:50%;background:#1E90FF;color:#fff;">${IconBold('check','w-3 h-3')}</span>` : `<span class="flex-shrink-0" style="width:22px;height:22px;border-radius:50%;border:2px solid #d1d5db;"></span>`}<span class="text-sm flex-1 ${ok ? 'text-gray-800' : 'text-gray-500'}">${text}</span>${ok ? '' : `<button onclick="courseCreateGoto(${goStep})" class="text-xs" style="color:#1E90FF;">Add</button>`}</div>`;
                const price = coursePriceFromDraft(d);
                const net = Math.round(price * (100 - PAID_SELLER_SHARE_PCT)) / 100;
                const sym = { GHS: '₵', NGN: '₦', USD: '$', ZAR: 'R', KES: 'KSh ' }[d.currency || 'GHS'] || ((d.currency || 'GHS') + ' ');
                return `
                  <div class="flex gap-3 bg-white rounded-3xl p-3 mb-3" style="box-shadow:0 4px 18px rgba(15,23,42,.08);border:1px solid rgba(0,0,0,.04);">
                    <div class="relative overflow-hidden flex-shrink-0" style="width:84px;height:84px;border-radius:18px;background:${courseFallbackGrad({ id: 'draft' })};">${d.photo ? `<img src="${escapeHtml(d.photo)}" alt="" class="absolute inset-0 w-full h-full object-cover">` : ''}</div>
                    <div class="min-w-0 flex-1"><div class="font-bold text-base text-gray-800 truncate">${escapeHtml(d.title || 'Untitled course')}</div><div class="text-xs text-gray-400" style="margin:3px 0 6px;">${d.modules.length} module${d.modules.length === 1 ? '' : 's'}, ${parts} part${parts === 1 ? '' : 's'}</div><span class="text-xs font-bold" style="color:${price > 0 ? '#1E90FF' : '#059669'};">${price > 0 ? sym + price : 'Free'}</span></div>
                  </div>
                  ${(() => {
                    const checks = [
                      [courseDraftHasFace(d), 'Cover picture or welcome video', 1],
                      [!!d.title.trim(), 'Title', 1],
                      [!!d.description.trim(), 'Description', 2],
                      [parts > 0, 'At least one module with a part', 3],
                    ];
                    const done = checks.filter(c => c[0]).length;
                    return `<div class="flex items-center justify-between" style="margin:18px 0 8px;"><span style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;font-size:16px;color:#1f2937;">Before you publish</span><span class="text-xs text-gray-400">${done} of ${checks.length} done</span></div>
                    <div class="bg-white rounded-3xl shadow-sm" style="padding:0 16px;">${checks.map((c, i) => row(c[0], c[1], c[2], i === 0)).join('')}</div>
                    <div class="text-xs text-gray-400" style="margin-top:10px;">Resources are optional${(d.resources || []).length ? ' (' + d.resources.length + ' added)' : ''}.</div>`;
                  })()}
                  ${price > 0 ? `<div class="bg-white rounded-3xl p-4 mt-4" style="box-shadow:0 4px 18px rgba(15,23,42,.08);border:1px solid rgba(0,0,0,.04);"><div class="text-[11px] font-bold uppercase tracking-wide text-gray-400">You earn</div><div class="text-sm mt-1"><b>${sym}${net}</b> from each ${sym}${price} sale <span class="text-gray-400">Stittch keeps ${PAID_SELLER_SHARE_PCT}%</span></div></div>` : ''}`;
              })() : ''}
            </div>
            </div>
            <div class="cx-fl cx-wizfl">
              ${flowBarHTML({ id: 'course-wizard', step, total: 4, backFn: 'courseCreateBack()', goFn: isLast ? 'publishNewCourse()' : 'courseCreateNext()', goLabel: 'Continue', lastLabel: isEditing ? 'Save changes' : 'Publish' })}
            </div>
            </div>`;
        }

        function courseDraftModuleHTML(m, mi){
          const count = (m.items || []).length;
          return `
            <div class="course-draft-module" style="padding-bottom:22px;margin-bottom:22px;border-bottom:1px solid rgba(107,114,128,0.18);">
              <div class="flex items-center gap-2 mb-3">
                <input type="text" value="${escapeHtml(m.title)}" oninput="updateCourseDraftModuleTitle(${mi}, this.value)" class="border border-gray-200 flex-1 min-w-0 bg-gray-100 rounded-xl px-3 py-2 text-sm font-semibold outline-none">
                <button onclick="removeCourseDraftModule(${mi})" class="text-red-500 flex-shrink-0">${Icon('close','w-4 h-4')}</button>
              </div>
              <textarea data-autogrow oninput="updateCourseDraftModuleDescription(${mi}, this.value)" placeholder="Module description (optional) -- what will students do in this module?" rows="2" class="border border-gray-200 w-full bg-gray-100 rounded-xl px-3 py-2 text-sm outline-none resize-none mb-2" style="overflow:hidden;">${escapeHtml(m.description || '')}</textarea>
              ${(m.items || []).map((it, ii) => `
                <div class="flex items-center justify-between gap-2 px-1 py-3 course-draft-part" style="border-top:1px solid rgba(107,114,128,0.18);">
                  <button onclick="openCourseEditItemPage('${DRAFT_COURSE_ID}', ${mi}, ${ii})" class="min-w-0 flex-1 text-left">
                    <div class="text-sm font-semibold text-gray-700 truncate">${escapeHtml(it.title || 'Untitled')}</div>
                    <div class="text-xs text-gray-400">${courseItemTypeLabel(it.type)}${it.duration ? ', ' + escapeHtml(it.duration) : ''}</div>
                  </button>
                  <div class="flex items-center gap-1 flex-shrink-0">
                    <button onclick="openCourseEditItemPage('${DRAFT_COURSE_ID}', ${mi}, ${ii})" class="text-gray-400" style="padding:2px;">${Icon('edit','w-4 h-4')}</button>
                    <button onclick="removeCourseDraftItem(${mi}, ${ii})" class="text-red-500" style="padding:2px;">${Icon('close','w-4 h-4')}</button>
                  </div>
                </div>`).join('')}
              <div class="text-xs text-gray-400 pt-3" style="border-top:1px solid rgba(107,114,128,0.18);">${count} part${count === 1 ? '' : 's'}</div>
            </div>`;
        }

        function courseDraftFinalItemsHTML(){
          const items = newCourseDraft.finalItems || [];
          return `
            <div class="bg-white rounded-3xl p-4 shadow-sm mb-3 border border-gray-100">
              <div class="flex items-center gap-2 mb-3">
                <span class="text-[9px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-gray-100 flex-shrink-0 text-gray-500">Final Project</span>
                <div class="text-xs text-gray-400">Not part of any specific module</div>
              </div>
              ${items.map((it, ii) => `
                <div class="flex items-center justify-between gap-2 bg-gray-50 rounded-xl px-3 py-2 mb-2" style="border:1px solid rgba(107,114,128,0.18);">
                  <div class="min-w-0 flex items-center gap-2">
                    ${(it.mediaType === 'image') ? `<img alt="Post image" src="${it.mediaUrl}" class="w-8 h-8 rounded-lg object-cover flex-shrink-0">` : ''}
                    ${(it.mediaType === 'video') ? `<div class="w-8 h-8 rounded-lg bg-black flex items-center justify-center flex-shrink-0 text-white">${Icon('video','w-3.5 h-3.5')}</div>` : ''}
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="text-[8px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-gray-200 text-gray-500 flex-shrink-0">Item</span>
                        <div class="text-sm font-semibold text-gray-700 truncate">${escapeHtml(it.title)}</div>
                      </div>
                      <div class="text-xs text-gray-400">${courseItemTypeLabel(it.type)}${it.duration ? ', ' + escapeHtml(it.duration) : ''}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1 flex-shrink-0">
                    <button onclick="openEditFinalItemForm(${ii})" class="text-gray-400" style="padding:2px;">${Icon('edit','w-4 h-4')}</button>
                    <button onclick="removeCourseDraftFinalItem(${ii})" class="text-red-500" style="padding:2px;">${Icon('close','w-4 h-4')}</button>
                  </div>
                </div>`).join('')}
              ${newCourseAddingItemModuleIndex === 'final' ? addCourseItemFormHTML() : `
                <button onclick="openAddFinalItemForm()" class="w-full flex items-center justify-center gap-2 rounded-xl py-2 font-semibold text-xs border border-dashed border-gray-300 text-gray-500">
                  ${Icon('plus','w-3.5 h-3.5')} Add Assignment, Project, or Quiz <span class="normal-case font-medium text-gray-400">(applies to the whole course)</span>
                </button>`}
            </div>`;
        }

        function addCourseItemFormHTML(){
          const d = newCourseAddingItemDraft;
          const isEditing = newCourseEditingItemIndex !== null;
          const isQuiz = courseItemIsQuiz(d.type);
          const isMedia = d.type === 'video' || d.type === 'image';
          const isPlaceable = d.type === 'assignment' || d.type === 'project' || isQuiz;
          const isFinal = newCourseAddingItemModuleIndex === 'final';
          const badgeText = isFinal
            ? (isEditing ? 'Editing this item, under Final Project' : 'This item will be placed under Final Project')
            : (isEditing ? 'Editing this Part, inside the Module above' : 'This is a Part, inside the Module above');
          return `
            <div class="bg-blue-50 rounded-2xl p-3 mb-2">
              <div class="flex items-center gap-1.5 mb-2">
                <span class="text-[8px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-white text-gray-500">${badgeText}</span>
              </div>
              <input type="text" value="${escapeHtml(d.title)}" oninput="updateAddingItemField('title', this.value)" placeholder="Part title" class="w-full bg-white rounded-xl px-3 py-2 text-sm outline-none mb-2">
              <div class="flex gap-1.5 overflow-x-auto no-scrollbar mb-2">
                ${courseItemTypes.map(t => `
                  <button onclick="setAddingItemType('${t.key}')" class="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${d.type === t.key ? 'text-white' : 'bg-white text-gray-500'}" style="${d.type === t.key ? `background:${NAVY};` : ''}">${t.label}</button>`).join('')}
              </div>
              ${isPlaceable ? `
                <div class="mb-2">
                  <label class="text-[10px] font-bold uppercase tracking-wide text-gray-400 mb-1 block">Where should this go?</label>
                  <select onchange="setAddingItemPlacement(this.value)" class="w-full bg-white rounded-xl px-3 py-2 text-sm outline-none border border-gray-200">
                    ${newCourseDraft.modules.map((m, mi) => `<option value="${mi}" ${newCourseAddingItemModuleIndex === mi ? 'selected' : ''}>${escapeHtml(m.title || 'Module ' + (mi + 1))}</option>`).join('')}
                    <option value="final" ${isFinal ? 'selected' : ''}>Final Project (not part of a module)</option>
                  </select>
                </div>
              ` : ''}
              ${isMedia ? `
                <input type="file" id="adding-item-media-input" accept="${d.type === 'video' ? 'video/*' : 'image/*'}" class="hidden" onchange="handleAddingItemMediaSelected(event)">
                ${d.mediaUrl ? `
                  <div class="relative rounded-xl overflow-hidden mb-2 bg-black" style="aspect-ratio:16/9;">
                    ${d.mediaType === 'image'
                      ? `<img alt="Post image" src="${d.mediaUrl}" class="w-full h-full object-cover">`
                      : `<video src="${d.mediaUrl}#t=1" data-thumb="1" class="w-full h-full object-cover" controls controlsList="nodownload noplaybackrate" playsinline preload="metadata"></video>`}
                    ${d.mediaUploading ? `<div class="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 text-white text-xs font-semibold"><span class="cx-btn-spin"></span>Uploading...</div>` : ''}
                    <button onclick="removeAddingItemMedia()" class="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">${IconBold('close','w-4 h-4')}</button>
                  </div>` : `
                  <button onclick="document.getElementById('adding-item-media-input').click()" class="w-full flex items-center justify-center gap-2 rounded-xl py-3 font-semibold text-xs border border-dashed border-gray-300 text-gray-500 bg-white mb-2">
                    ${Icon('camera','w-4 h-4')} Upload ${d.type === 'video' ? 'a video' : 'a picture'}
                  </button>`}
              ` : ''}
              <input type="text" value="${escapeHtml(d.duration)}" oninput="updateAddingItemField('duration', this.value)" placeholder="Duration, e.g. 5 min" class="w-full bg-white rounded-xl px-3 py-2 text-sm outline-none mb-2">
              ${!isQuiz ? `
                <textarea oninput="updateAddingItemField('description', this.value)" placeholder="${isMedia ? 'Describe this ' + (d.type === 'video' ? 'video' : 'picture') + ' (optional)' : 'Content / instructions'}" rows="2" class="w-full bg-white rounded-xl px-3 py-2 text-sm outline-none resize-none mb-2">${escapeHtml(d.description)}</textarea>` : `
                <div class="mb-2">
                  ${d.questions.map((q, qi) => addCourseItemQuestionHTML(q, qi)).join('')}
                  <button onclick="addAddingItemQuestion()" class="w-full flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold text-xs border border-dashed border-gray-300 text-gray-500 bg-white">
                    ${Icon('plus','w-3.5 h-3.5')} Add Question
                  </button>
                </div>`}
              <div class="flex gap-2">
                <button onclick="cancelAddCourseItem()" class="flex-1 rounded-xl py-2 font-semibold text-xs text-gray-500 bg-white">Cancel</button>
                <button onclick="confirmAddCourseItem()" class="flex-1 rounded-full py-2 font-semibold text-xs text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">${d.mediaUploading ? 'Uploading...' : (isEditing ? 'Save Changes' : 'Add')}</button>
              </div>
            </div>`;
        }

        function addCourseItemQuestionHTML(q, qi){
          return `
            <div class="bg-white rounded-xl p-2.5 mb-2">
              <div class="flex items-center gap-2 mb-3">
                <input type="text" value="${escapeHtml(q.text)}" oninput="updateAddingItemQuestionText(${qi}, this.value)" placeholder="Question ${qi + 1}" class="flex-1 min-w-0 bg-gray-100 rounded-lg px-2.5 py-1.5 text-xs outline-none">
                <button onclick="removeAddingItemQuestion(${qi})" class="text-red-500 flex-shrink-0">${Icon('close','w-3.5 h-3.5')}</button>
              </div>
              ${q.options.map((opt, oi) => `
                <div class="flex items-center gap-2 mb-2">
                  <button onclick="setAddingItemCorrect(${qi},${oi})" class="flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center ${q.correct === oi ? 'border-emerald-600' : 'border-gray-300'}">
                    ${q.correct === oi ? '<span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>' : ''}
                  </button>
                  <input type="text" value="${escapeHtml(opt)}" oninput="updateAddingItemOption(${qi},${oi}, this.value)" placeholder="Option ${oi + 1}" class="flex-1 min-w-0 bg-gray-100 rounded-lg px-2.5 py-1.5 text-xs outline-none">
                </div>`).join('')}
            </div>`;
        }


        // ---- Realtime class sync (join/update/delete) ----




        const classSaveTimers = {};
        function queueSaveClassRemote(cls){
          if (!cls || !cls.id) return;
          if (cls.virtualCourseId) {
            const vc = allCourses.find(x => x.id === cls.virtualCourseId);
            if (vc) { if (classSaveTimers[cls.id]) clearTimeout(classSaveTimers[cls.id]); classSaveTimers[cls.id] = setTimeout(() => postCourseInsertRemote(vc), 600); }
            return;
          }
        }

        // ---- Paid-class entrance confirmation (shown before Paystack ever opens) ----

        // ---- Class detail screen (tabs, dashboard) ----



        // ---- Student roster photos (People tab) ----

        // ---- Class sub-pages: People, Class profile (teacher) and My class report (student) ----

        // ---- Small chart helpers (no panels, text sits on the page background) ----

        // ---- Class messaging: teacher <-> student 1:1 text threads inside a class ----


        // ---- Downloadable class report (PDF with grades, ranking and graphs) ----



        // ---- Class stream tab (announcements + comments) ----

        // ---- Delete announcement (teacher only) ----



        // ---- Live sessions on a course: a course acts like a "virtual space" for the call ----
        // Live-session call code is keyed by a class id. A course session uses "course:<courseId>"
        // and these helpers give it a class-like object, so calling and ending work the same.
        const courseVClassCache = {};
        function courseVirtualClass(courseId){
          const cur = () => allCourses.find(x => x.id === courseId);
          if (!cur()) return null;
          let v = courseVClassCache[courseId];
          if (v) return v;
          v = { id: 'course:' + courseId, virtualCourseId: courseId };
          Object.defineProperties(v, {
            name: { enumerable: true, get: () => (cur() ? cur().title : 'Course') },
            role: { enumerable: true, get: () => (cur() && canManageCourse(cur()) ? 'teacher' : 'student') },
            teacherId: { enumerable: true, get: () => (cur() ? cur().createdBy : null) },
            members: { enumerable: true, get: () => (cur() ? (cur().enrolledUsers || []).map(u => u.id).filter(Boolean) : []) },
            lectures: { enumerable: true, get: () => { const c = cur(); if (!c) return []; if (!Array.isArray(c.liveSessions)) c.liveSessions = []; return c.liveSessions; }, set: (val) => { const c = cur(); if (c) c.liveSessions = val; } },
            // ended sessions and their recordings are kept on the course
            callLog: { enumerable: true, get: () => { const c = cur(); return (c && Array.isArray(c.liveLog)) ? c.liveLog : []; }, set: (val) => { const c = cur(); if (c) c.liveLog = (val || []).slice(-30); } },
          });
          courseVClassCache[courseId] = v;
          return v;
        }
        function lectureClassById(id){
          if (!id) return null;
          if (String(id).indexOf('course:') === 0) return courseVirtualClass(String(id).slice(7));
          return null;
        }
        function lectureAllClasses(){
          const out = [];
          (allCourses || []).forEach(c => { if (Array.isArray(c.liveSessions) && c.liveSessions.length) { const v = courseVirtualClass(c.id); if (v) out.push(v); } });
          return out;
        }

        // ---- Live lecture list + invite links ----


        // ---- Lecture recording (teacher): mixes mic + everyone's audio, records video, saves to storage ----
        let lectureRec = { on: false, recorder: null, chunks: [], ctx: null, dest: null, srcIds: {}, syncTimer: null, drawTimer: null, mime: '', startedAt: 0 };

        function lectureRecSyncSources(){
          if (!lectureRec.on || !lectureRec.ctx) return;
          const add = (key, stream) => {
            if (!stream || lectureRec.srcIds[key] === stream.id) return;
            if (!stream.getAudioTracks().length) return;
            try { lectureRec.ctx.createMediaStreamSource(stream).connect(lectureRec.dest); lectureRec.srcIds[key] = stream.id; } catch (e) {}
          };
          add('me', lectureLocalStream);
          Object.keys(lectureRemoteStreams || {}).forEach(pid => add(pid, lectureRemoteStreams[pid]));
        }


        // Draws what the class is looking at (slides, whiteboard, shared screen or camera) onto one canvas for the recording
        function lectureRecMakeCompositor(){
          const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
          const g = cv.getContext('2d');
          const mkVid = () => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px;opacity:0;'; document.body.appendChild(v); return v; };
          const camVid = mkVid(), scrVid = mkVid();
          const feed = (v, st) => { if (v.srcObject !== st) { v.srcObject = st || null; if (st) v.play().catch(() => {}); } };
          const fit = (src, sw, sh) => { if (!sw || !sh) return; const k = Math.min(1280 / sw, 720 / sh); const w = sw * k, h = sh * k; try { g.drawImage(src, (1280 - w) / 2, (720 - h) / 2, w, h); } catch (e) {} };
          const wrap = (txt, x, y, maxW, lh) => { const words = String(txt).split(' '); let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }); g.fillText(line, x, y); return y + lh; };
          const draw = () => {
            g.fillStyle = '#14235a'; g.fillRect(0, 0, 1280, 720);
            const view = liveLectureState.view;
            if (view === 'slides' && lectureSlides) {
              if (lectureSlides.type === 'pdf') {
                const c = document.getElementById('lecture-slide-canvas');
                if (c && c.width) fit(c, c.width, c.height);
              } else {
                const sl = lectureSlides.slides[lectureSlides.current];
                if (sl) {
                  g.fillStyle = '#fff'; g.fillRect(80, 60, 1120, 600);
                  g.fillStyle = '#14235a'; g.font = 'bold 54px sans-serif';
                  let y = wrap(sl.title, 130, 150, 1020, 64) + 20;
                  g.font = '36px sans-serif'; g.fillStyle = '#374151';
                  sl.bullets.slice(0, 8).forEach(b => { y = wrap('•  ' + b, 140, y, 1000, 46) + 6; });
                }
              }
            } else if (view === 'whiteboard') {
              const c = document.getElementById('lecture-whiteboard-canvas');
              g.fillStyle = '#fff'; g.fillRect(0, 0, 1280, 720);
              if (c && c.width) fit(c, c.width, c.height);
            } else if (lectureScreenStream && lectureScreenStream.getVideoTracks()[0]) {
              feed(scrVid, lectureScreenStream); fit(scrVid, scrVid.videoWidth, scrVid.videoHeight);
            } else if (lectureLocalStream && lectureLocalStream.getVideoTracks()[0] && !liveLectureState.camOff) {
              feed(camVid, lectureLocalStream); fit(camVid, camVid.videoWidth, camVid.videoHeight);
            } else {
              g.fillStyle = '#fff'; g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.fillText('Live lecture', 640, 370); g.textAlign = 'left';
            }
          };
          draw();
          const timer = setInterval(draw, 66);
          const stream = cv.captureStream(15);
          return { stream, timer, cleanup: () => { clearInterval(timer); [camVid, scrVid].forEach(v => { try { v.srcObject = null; v.remove(); } catch (e) {} }); } };
        }

        function toggleLectureRecording(){
          closeLectureSheets();
          if (lectureRec.on) { endLectureRecordingEarly(); return; }
          if (!lectureIsTeacher()) return;
          if (typeof MediaRecorder === 'undefined') { pushInAppNotification('Recording not supported', 'Try Chrome or Safari 14.5 or newer.'); return; }
          try {
            const AC = window.AudioContext || window.webkitAudioContext;
            const ctx = new AC();
            const dest = ctx.createMediaStreamDestination();
            const out = new MediaStream(dest.stream.getAudioTracks());
            const comp = lectureRecMakeCompositor();
            comp.stream.getVideoTracks().forEach(t => out.addTrack(t));
            const mimes = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
            const mime = mimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
            const rec = new MediaRecorder(out, mime ? { mimeType: mime } : undefined);
            lectureRec = { on: true, recorder: rec, chunks: [], ctx, dest, srcIds: {}, syncTimer: null, drawTimer: null, cleanup: comp.cleanup, mime: rec.mimeType || mime, startedAt: Date.now() };
            rec.ondataavailable = e => { if (e.data && e.data.size) lectureRec.chunks.push(e.data); };
            lectureRecSyncSources();
            lectureRec.syncTimer = setInterval(lectureRecSyncSources, 3000);
            rec.start(2000);
            pushInAppNotification('Recording started', 'Everyone in class can see you are recording.');
            try { broadcastLectureSignal({ type: 'recording', on: true }); } catch (e) {}
          } catch (err) {
            console.warn('Lecture recording failed to start', err);
            lectureRec.on = false;
            pushInAppNotification('Could not start recording', 'Check mic permission and try again.');
          }
        }

        // stop and keep chunks; resolves to a Blob (or null when nothing was captured)
        function stopLectureRecording(){
          const r = lectureRec;
          if (!r.on || !r.recorder) return Promise.resolve(null);
          clearInterval(r.syncTimer);
          try { r.cleanup && r.cleanup(); } catch (e) {}
          return new Promise(resolve => {
            const finish = () => {
              const blob = r.chunks.length ? new Blob(r.chunks, { type: r.mime || 'video/webm' }) : null;
              try { r.ctx && r.ctx.close(); } catch (e) {}
              resolve(blob);
            };
            r.recorder.onstop = finish;
            try { if (r.recorder.state !== 'inactive') r.recorder.stop(); else finish(); } catch (e) { finish(); }
            lectureRec = { on: false, recorder: null, chunks: [], ctx: null, dest: null, srcIds: {}, syncTimer: null, drawTimer: null, mime: '', startedAt: 0 };
            try { broadcastLectureSignal({ type: 'recording', on: false }); } catch (e) {}
          });
        }

        function endLectureRecordingEarly(){
          // stop now, keep the file, upload with the lecture when it ends
          const p = stopLectureRecording();
          lectureRecPending = p;
          pushInAppNotification('Recording stopped', 'It will be saved when you end the class.');
        }
        let lectureRecPending = null;

        async function saveLectureRecording(cls, lectureId, stopPromise){
          const blob = await (lectureRecPending || stopPromise);
          lectureRecPending = null;
          if (!blob || blob.size < 2048) return;
          const sb = getSupabaseClient();
          if (!sb) { pushInAppNotification('Recording not saved', 'You are offline.'); return; }
          const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
          const path = `${lectureId}/recording-${Date.now()}.${ext}`;
          pushInAppNotification('Saving recording', 'Keep the app open until it finishes.');
          try {
            const { error } = await sb.storage.from(LECTURE_STORAGE_BUCKET).upload(path, blob, { contentType: blob.type, upsert: true });
            if (error) throw error;
            const { data } = sb.storage.from(LECTURE_STORAGE_BUCKET).getPublicUrl(path);
            const url = data && data.publicUrl;
            const entry = (cls.callLog || []).find(c => c.id === lectureId);
            if (entry && url) { entry.recordingUrl = url; entry.recordingType = blob.type; queueSaveClassRemote(cls); }
            pushInAppNotification('Recording saved', 'Students can now watch it on the course page.');
          } catch (err) {
            console.warn('Recording upload failed', err);
            pushInAppNotification('Recording not saved', 'Upload failed. Check your connection and the lecture-files bucket.');
          }
        }

        function playLectureRecording(url){
          window.open(url, '_blank', 'noopener');
        }

        function classRecordingsListHTML(cls){
          const recs = (cls.callLog || []).filter(c => c.recordingUrl).slice(-5).reverse();
          if (!recs.length) return '';
          return `<div class="mb-5"><div class="text-sm font-semibold mb-2">Recordings</div>${recs.map(c => `
            <button onclick="playLectureRecording('${escapeHtml(c.recordingUrl)}')" class="call-min-card w-full flex items-center justify-between px-4 py-3 mb-3 rounded-2xl bg-white text-left" style="font-weight:400;">
              <span style="font-weight:400;"><span style="font-weight:400;font-size:15px;">${escapeHtml(c.title || 'Live session')}</span><br><small style="font-weight:400;color:#6b7280;">${new Date(c.endedAt).toLocaleDateString()}, ${Math.round((c.seconds || 0) / 60)} min</small></span>
              <span class="text-xs" style="font-weight:700;background:#1e90ff;color:#fff;border-radius:16px;corner-shape:squircle;padding:8px 16px;flex-shrink:0;margin-left:12px;">Watch</span>
            </button>`).join('')}</div>`;
        }



        // ---- Scheduled lecture countdown ----
        const LECTURE_AUTO_START_GRACE_MS = 10 * 60 * 1000;
        const LECTURE_ALERT_MILESTONES = [
          { ms: 60 * 60 * 1000, label: '1 hour' },
          { ms: 15 * 60 * 1000, label: '15 minutes' },
          { ms: 5 * 60 * 1000, label: '5 minutes' },
          { ms: 60 * 1000, label: '1 minute' },
        ];
        function lectureStartMs(l){
          if (!l || !l.date || !l.time) return NaN;
          const t = new Date(l.date + 'T' + l.time + ':00').getTime();
          return t;
        }
        function formatLectureCountdown(ms){
          if (ms <= 0) return 'Starting...';
          let s = Math.floor(ms / 1000);
          const d = Math.floor(s / 86400); s -= d * 86400;
          const h = Math.floor(s / 3600); s -= h * 3600;
          const m = Math.floor(s / 60); s -= m * 60;
          const pad = n => String(n).padStart(2, '0');
          if (d > 0) return d + 'd ' + h + 'h ' + pad(m) + 'm ' + pad(s) + 's';
          if (h > 0) return h + 'h ' + pad(m) + 'm ' + pad(s) + 's';
          return m + 'm ' + pad(s) + 's';
        }
        // Plain two-line text (no pill): "Call starts in" on top, the live countdown below it.
        function lectureCountdownInnerHTML(ms){
          return `<span style="display:block;">Call starts in</span><span style="display:block;">${escapeHtml(formatLectureCountdown(ms))}</span>`;
        }
        function lectureCountdownPillHTML(l){
          const left = lectureStartMs(l) - Date.now();
          const overdue = left < -LECTURE_AUTO_START_GRACE_MS;
          return `<span data-lecture-countdown="${l.id}" class="text-xs font-bold flex-shrink-0" style="color:#1e90ff;white-space:nowrap;text-align:right;line-height:1.35;">${overdue ? '<span style="display:block;">Call starts in</span><span style="display:block;">0s</span>' : lectureCountdownInnerHTML(left)}</span>`;
        }
        function lectureCountdownSlotHTML(l, isTeacher, vClassId){
          const left = lectureStartMs(l) - Date.now();
          if (left < -LECTURE_AUTO_START_GRACE_MS) {
            return isTeacher ? `<button onclick="startScheduledLectureNow('${l.id}'${vClassId ? ",'" + vClassId + "'" : ''})" class="text-xs font-bold px-4 py-2 rounded-full text-white flex-shrink-0" style="background:${NAVY};">Start now</button>` : `<span class="text-xs font-semibold text-gray-400 flex-shrink-0">Waiting for moderator</span>`;
          }
          return lectureCountdownPillHTML(l);
        }

        const lectureAutoStarted = {};
        function lectureAlertKey(lid, ms){ return 'stitchLecAlert:' + lid + ':' + ms; }
        function fireLectureAlert(cls, l, label){
          const title = 'Call starts in ' + label;
          const body = (l.title || 'Session') + ', ' + cls.name;
          if (typeof notifPrefAllows === 'function' && !notifPrefAllows('reminders')) { pushBellNotification(title, body); return; }
          if ('Notification' in window && Notification.permission === 'granted') {
            try { new Notification(title, { body, tag: 'lecture-countdown-' + l.id }); } catch (e) {}
          }
          pushBellNotification(title, body);
        }
        // A scheduled meeting nobody started within a day of its time gets dropped.
        // Only the teacher's device deletes it. Everyone else just stops seeing it.
        const LECTURE_EXPIRE_AFTER_MS = 24 * 60 * 60 * 1000;
        const lectureExpiryNotified = {};
        function lectureIsExpired(l){
          if (!l || l.status !== 'scheduled') return false;
          const start = lectureStartMs(l);
          return !isNaN(start) && (Date.now() - start) > LECTURE_EXPIRE_AFTER_MS;
        }
        function sweepExpiredScheduledLectures(){
          const removed = [];
          lectureAllClasses().forEach(cls => {
            if (!cls || cls.role !== 'teacher') return;
            const list = cls.lectures || [];
            const expired = list.filter(lectureIsExpired);
            if (!expired.length) return;
            cls.lectures = list.filter(l => !lectureIsExpired(l));
            queueSaveClassRemote(cls);
            expired.forEach(l => {
              if (lectureExpiryNotified[l.id]) return;
              lectureExpiryNotified[l.id] = true;
              removed.push({ cls, l });
              if (typeof addNotif === 'function') {
                addNotif({
                  id: 'lecture-expired-' + l.id,
                  type: 'classroom',
                  source: 'classroom',
                  icon: 'video',
                  iconBg: 'bg-amber-50',
                  iconClass: 'text-amber-600',
                  name: cls.name || 'Your course',
                  message: `Your scheduled meeting "${l.title || 'Session'}" (${formatReminderDate(l.date)} at ${formatTime12(l.time)}) was removed because nobody joined it within a day.`,
                  classId: cls.id,
                });
              }
            });
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'courseDetail' && currentCourseId === cls.virtualCourseId) {
              const ov = document.getElementById('overlay');
              if (ov) ov.innerHTML = courseDetailHTML();
            }
          });
          if (removed.length) {
            const one = removed.length === 1;
            const title = one ? 'Scheduled meeting removed' : removed.length + ' scheduled meetings removed';
            const body = one
              ? `"${removed[0].l.title || 'Session'}" in ${removed[0].cls.name} was removed because nobody joined it within a day.`
              : 'They were removed because nobody joined them within a day.';
            if ('Notification' in window && Notification.permission === 'granted') {
              try { new Notification(title, { body, tag: 'lecture-expired' }); } catch (e) {}
            }
            pushBellNotification(title, body);
          }
        }

        function lectureCountdownTick(){
          sweepExpiredScheduledLectures();
          const now = Date.now();
          lectureAllClasses().forEach(cls => {
            (cls.lectures || []).forEach(l => {
              if (l.status !== 'scheduled') return;
              const start = lectureStartMs(l);
              if (isNaN(start)) return;
              const left = start - now;
              // keep any visible countdown text in step
              document.querySelectorAll('[data-lecture-countdown="' + l.id + '"]').forEach(el => {
                el.innerHTML = lectureCountdownInnerHTML(left);
              });
              // timely alerts: only when a milestone was just crossed, once per device
              LECTURE_ALERT_MILESTONES.forEach(m => {
                if (left > m.ms) return;
                const key = lectureAlertKey(l.id, m.ms);
                let done = false;
                try { done = !!localStorage.getItem(key); } catch (e) {}
                if (done) return;
                try { localStorage.setItem(key, '1'); } catch (e) {}
                if (m.ms - left <= 90 * 1000) fireLectureAlert(cls, l, m.label);
              });
              // countdown finished: the teacher's device starts the call and alerts everyone
              if (left <= 0 && left >= -LECTURE_AUTO_START_GRACE_MS && cls.role === 'teacher' && !lectureAutoStarted[l.id]) {
                lectureAutoStarted[l.id] = true;
                startScheduledLectureNow(l.id, cls.id);
              }
            });
          });
        }
        if (!window.__lectureCountdownTimer) window.__lectureCountdownTimer = setInterval(lectureCountdownTick, 1000);


        function buildLectureInviteLink(classId, lectureId){
          return window.location.origin + window.location.pathname + '?joinLecture=' + encodeURIComponent(classId + ':' + lectureId);
        }

        function copyLectureLink(classId, lectureId){
          const link = buildLectureInviteLink(classId, lectureId);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).catch(() => {});
          }
          pushInAppNotification('Link copied', 'Session link copied to your clipboard.');
        }

        function shareLectureLink(classId, lectureId){
          const link = buildLectureInviteLink(classId, lectureId);
          if (typeof openCallShareSheet === 'function') {
            const cls = lectureClassById(classId);
            openCallShareSheet({ kind: 'session', link, title: (cls && cls.name) || 'Live session' });
            return;
          }
          if (navigator.share) {
            navigator.share({ title: 'Join this session', text: "Join this live session on Stittch.", url: link }).catch(() => {});
          } else {
            copyLectureLink(classId, lectureId);
          }
        }

        let liveLectureState = { classId: null, lectureId: null, connected: false, seconds: 0, muted: false, camOff: false, handRaised: false, view: 'grid', screenSharing: false };

        let guestLectureMode = false;
        let lectureTickInterval = null;
        let lectureLocalStream = null; 
        let lectureScreenStream = null;
        let lectureMoreSheetOpen = false;
        let lecturePeopleSheetOpen = false;
        let lectureReactionsSheetOpen = false;
        let lectureFloatingReactions = []; 
        let lectureCommentSheetOpen = false;
        let lectureFloatingComments = []; 
        let lectureAttachments = []; 
        let lectureResourcesPanelOpen = false; 
        let inLectureCall = false;
        let inExamAnnotate = false;

        // ---- Starting/joining a live lecture + incoming ring ----
        function clearLectureTimer(){
          if (lectureTickInterval) { clearInterval(lectureTickInterval); lectureTickInterval = null; }
        }

        function escapeHtml(str){
          return String(str == null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        // ---- Lightweight rich text: **bold**, *italic*, __underline__, "- " bullet lines ----
        function inlineRichFormat(s){
          // Italic is no longer supported: any leftover *text* shows as plain text.
          return s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/\*(.+?)\*/g, '$1');
        }

        // Code in a lesson looks like a picture of a real editor: black in light and dark mode, window buttons, file name, line numbers.
        // `lines` are already escaped.
        function codeScreenHTML(lines){
          const src = lines.join('\n');
          const kind = /&lt;\/?[a-z!]/i.test(src) ? 'html' : /^\s*[.#@a-z][^=\n]*\{\s*$/m.test(src) ? 'css' : /^=/.test(src.trim()) ? 'xl' : 'py';
          const file = { html: 'index.html', css: 'style.css', xl: 'Formula bar', py: 'main.py' }[kind];
          const c = (col, t) => `<span style="color:${col}!important">${t}</span>`;
          const paint = line => {
            // one pass, left to right: strings, tags, words, numbers
            const re = kind === 'html' ? /(&quot;.*?&quot;)|(&lt;[!\/]?[a-z0-9]+|&gt;)|([a-z-]+)(?==)/gi
              : kind === 'css' ? /(#[0-9a-f]{3,6}\b)|(^\s*[.@#]?[a-z0-9 .-]+(?=\{|\())|([a-z-]+)(?=:)/gi
              : /(&quot;.*?&quot;)|\b(def|return|if|elif|else|for|in|while|and|or|not|SUM|AVERAGE|MAX|MIN|COUNT|IF|COUNTIF|SUMIF)\b|\b(print|input|int|len|range|sum|append)(?=\()/g;
            const cols = kind === 'css' ? ['#ce9178', '#d7ba7d', '#9cdcfe'] : ['#ce9178', '#569cd6', kind === 'html' ? '#9cdcfe' : '#dcdcaa'];
            return line.replace(re, (m, a, b, d) => c(a ? cols[0] : b ? cols[1] : cols[2], m)) || ' ';
          };
          const dot = col => `<i style="width:10px;height:10px;border-radius:50%;background:${col}!important;display:block;"></i>`;
          return `<div class="code-shot" style="margin:10px 0 12px;border-radius:12px;overflow:hidden;background:#0c0c0c!important;border:1px solid #2e2e2e;">
            <div style="display:flex;align-items:center;gap:7px;height:32px;padding:0 12px;background:#1f1f1f!important;">${dot('#ff5f57')}${dot('#febc2e')}${dot('#28c840')}<span style="margin-left:8px;font:500 12px/1 ui-monospace,Menlo,Consolas,monospace;color:#a8a8a8!important;">${file}</span></div>
            <div style="overflow-x:auto;padding:12px 14px 13px 0;"><pre style="margin:0;font:500 13.5px/1.65 ui-monospace,Menlo,Consolas,monospace;color:#f0f0f0!important;background:none!important;white-space:pre;display:inline-block;min-width:100%;">${lines.map((l, n) => `<span aria-hidden="true" style="display:inline-block;width:34px;padding-right:12px;text-align:right;color:#6a6a6a!important;user-select:none;-webkit-user-select:none;">${n + 1}</span>${paint(l)}`).join('\n')}</pre></div></div>`;
        }
        function renderRichText(str){
          if (!str) return '';
          // Bullets are no longer supported: a leading "- " is dropped and the line shows as plain
          // text
          // ``` on its own line opens and closes a block of code (spaces kept); web addresses become links
          let code = null;
          const link = t => t.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)]/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="color:#1e90ff;font-weight:600;overflow-wrap:anywhere;">${u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>`);
          return escapeHtml(str).split('\n').map((line, i, all) => {
            if (line.trim() === '```') {
              if (code === null) { code = []; return ''; }
              const out = codeScreenHTML(code);
              code = null; return out;
            }
            if (code !== null) { code.push(line); return i === all.length - 1 ? codeScreenHTML(code) : ''; }
            const plain = line.replace(/^-\s+/, '');
            return plain.trim() ? `<div>${/https?:\/\//.test(plain) ? link(plain) : inlineRichFormat(plain)}</div>` : '<div>&nbsp;</div>';
          }).join('');
        }

        function insertRichFormatAtSelection(el, format){
          const start = el.selectionStart, end = el.selectionEnd;
          const value = el.value;
          const selected = value.slice(start, end);
          let inserted;
          if (format === 'bold') inserted = `**${selected || 'bold text'}**`;
          else if (format === 'underline') inserted = `__${selected || 'underlined text'}__`;
          else return el.value;
          const newValue = value.slice(0, start) + inserted + value.slice(end);
          el.value = newValue;
          if (typeof autoGrowTextarea === 'function') autoGrowTextarea(el);
          const cursor = start + inserted.length;
          el.focus();
          el.setSelectionRange(cursor, cursor);
          return newValue;
        }

        // Descriptions on the Add Module / Add Part pages must be at least this many words.
        const COURSE_DESC_MIN_WORDS = 50;
        function countDescWords(text){
          return String(text || '')
            .replace(/\*\*|__|\*/g, ' ')
            .replace(/^\s*-\s+/gm, ' ')
            .split(/\s+/).filter(Boolean).length;
        }
        function descCounterHTML(id, text){
          const n = countDescWords(text);
          const ok = n >= COURSE_DESC_MIN_WORDS;
          return `<div id="${id}" class="text-xs ${ok ? 'text-emerald-600' : 'text-gray-400'}" style="margin-top:6px;">${n} / ${COURSE_DESC_MIN_WORDS} words minimum</div>`;
        }
        // Updates the counter text/colour in place so the page never re-renders or jumps while
        // typing
        function refreshDescCounter(id, text){
          const el = document.getElementById(id);
          if (!el) return;
          const n = countDescWords(text);
          const ok = n >= COURSE_DESC_MIN_WORDS;
          el.textContent = n + ' / ' + COURSE_DESC_MIN_WORDS + ' words minimum';
          el.className = 'text-xs ' + (ok ? 'text-emerald-600' : 'text-gray-400');
        }

        function richTextToolbarHTML(formatFnName, opts){
          const simple = !!(opts && opts.simple); // simple = Bold + Underline only
          return `
            <div class="flex items-center gap-1.5" style="margin-bottom:5px;">
              <button type="button" onclick="${formatFnName}('bold')" class="w-8 h-7 rounded-lg bg-gray-100 flex items-center justify-center font-bold text-xs text-gray-600">B</button>
              ${simple ? '' : `
              <button type="button" onclick="${formatFnName}('underline')" class="w-8 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-gray-600" style="text-decoration:underline;">U</button>
              `}
            </div>`;
        }

        function formatCourseItemDesc(format){
          const el = document.getElementById('course-item-page-desc');
          if (!el) return;
          updateCourseItemPageField('description', insertRichFormatAtSelection(el, format));
        }

        function formatCourseModuleDesc(format){
          const el = document.getElementById('course-add-module-desc');
          if (!el) return;
          updateCourseAddModuleField('description', insertRichFormatAtSelection(el, format));
        }

        function formatNewCourseDesc(format){
          const el = document.getElementById('new-course-desc');
          if (!el) return;
          updateNewCourseField('description', insertRichFormatAtSelection(el, format));
        }

        function gradIcon(svgMarkup){
          return svgMarkup.replace(/currentColor/g, 'url(#navyRoyalGrad)');
        }

        function escapeForJsAttr(str){
          const jsSafe = String(str == null ? '' : str)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/"/g, '\\"')
            .replace(/\r?\n/g, '\\n');
          return escapeHtml(jsSafe);
        }


        function startScheduledLectureNow(id, classId){
          const cls = lectureClassById(classId);
          if (!cls) return;
          const l = (cls.lectures || []).find(x => x.id === id);
          if (!l || l.status === 'live') return;
          l.status = 'live';
          queueSaveClassRemote(cls);
          ringClassMembersForLecture(cls, l);
          joinLiveLecture(id, cls.id);
        }

        let incomingLectureCallChannel = null;
        let incomingLectureCallSubscribedForUserId = null;
        let incomingLectureCallInfo = null; 
        let incomingLectureCallRingTimeout = null;

        async function subscribeToIncomingLectureCalls(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (incomingLectureCallChannel && incomingLectureCallSubscribedForUserId === myId) return;
          if (incomingLectureCallChannel) { try { sb.removeChannel(incomingLectureCallChannel); } catch (e) {  } incomingLectureCallChannel = null; }
          incomingLectureCallSubscribedForUserId = myId;
          incomingLectureCallChannel = sb.channel('incoming-lecture-calls:' + myId, { config: { private: true, broadcast: { self: false } } })
            .on('broadcast', { event: 'ring' }, ({ payload }) => handleIncomingLectureRing(payload))
            .subscribe();
        }

        function broadcastLectureRingToUser(userId, payload){
          const sb = getSupabaseClient();
          if (!sb || !userId) return;
          sb.rpc('ring_user', { p_to: userId, p_event: 'lecture', p_payload: payload }).then(r => { if (r && r.error) console.warn('Session ring not sent:', r.error.message); }, () => {});
        }

        async function ringClassMembersForLecture(cls, lecture){
          const members = Array.isArray(cls.members) ? cls.members : [];
          if (!members.length) return; 
          const myId = await getCurrentUserId();
          const callerName = (typeof profileData !== 'undefined' && profileData.name) || 'Your moderator';
          const callerPhoto = (typeof profileData !== 'undefined' && profileData.photo) || null;
          const lecturePayload = { id: lecture.id, title: lecture.title, date: lecture.date, time: lecture.time };
          members.forEach(uid => {
            if (!uid || uid === myId) return;
            broadcastLectureRingToUser(uid, { classId: cls.id, className: cls.name, lecture: lecturePayload, callerName, callerPhoto });
            sendPushTo(uid, {
              title: `${callerName} started a session in ${cls.name}`,
              body: lecture.title || 'Live session',
              tag: 'lecture-' + lecture.id,
              data: { kind: 'lecture', classId: cls.id, lectureId: lecture.id },
            });
          });
        }

        let lectureRingVibId = null;
        function startLectureRingtone(){
          stopLectureRingtone();
          try {
            if (!(typeof soundMuted !== 'undefined' && soundMuted) && typeof getRingtoneAudio === 'function') {
              const a = getRingtoneAudio();
              if (a) { a.currentTime = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); }
            }
            const buzz = () => { if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]); };
            buzz(); lectureRingVibId = setInterval(buzz, 4000);
          } catch (e) {}
        }
        function stopLectureRingtone(){
          try { if (lectureRingVibId) { clearInterval(lectureRingVibId); lectureRingVibId = null; } } catch (e) {}
          try { if (typeof ringtoneAudioEl !== 'undefined' && ringtoneAudioEl && !(typeof incomingCallInfo !== 'undefined' && incomingCallInfo)) { ringtoneAudioEl.pause(); ringtoneAudioEl.currentTime = 0; } } catch (e) {}
          try { if (navigator.vibrate && !(typeof incomingCallInfo !== 'undefined' && incomingCallInfo)) navigator.vibrate(0); } catch (e) {}
        }

        function handleIncomingLectureRing(payload){
          if (!payload || !payload.classId || !payload.lecture || !payload.lecture.id) return;
          if (typeof callState !== 'undefined' && callState.convoId) return;
          if (incomingLectureCallInfo) return;
          if (liveLectureState.connected && liveLectureState.lectureId === payload.lecture.id) return;
          incomingLectureCallInfo = payload;
          openOverlay('incomingLectureCall');
          startLectureRingtone();
          clearTimeout(incomingLectureCallRingTimeout);
          incomingLectureCallRingTimeout = setTimeout(() => declineIncomingLectureCall(), 45000);
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'lecture-' + payload.lecture.id,
              type: 'classroom',
              source: 'classroom',
              icon: 'video',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name: payload.className || 'Your course',
              message: `${payload.callerName || 'Your moderator'} started "${payload.lecture.title || 'Live Session'}"`,
              classId: payload.classId,
            });
          }
        }


        async function acceptIncomingLectureCall(){
          if (!incomingLectureCallInfo) return;
          clearTimeout(incomingLectureCallRingTimeout); incomingLectureCallRingTimeout = null; stopLectureRingtone();
          const { classId, lecture } = incomingLectureCallInfo;
          incomingLectureCallInfo = null;
          if (String(classId).indexOf('course:') === 0) {
            const vcls = courseVirtualClass(String(classId).slice(7));
            if (!vcls) { openAppAlertModal("Couldn't open that course session right now. Please try again."); return; }
            const list = vcls.lectures;
            const ex = list.find(l => l.id === lecture.id);
            if (ex) ex.status = 'live'; else list.unshift(Object.assign({ status: 'live' }, lecture));
            joinLiveLecture(lecture.id, classId);
            return;
          }
          openAppAlertModal('This session is no longer available.');
        }

        function declineIncomingLectureCall(fromPopState){
          clearTimeout(incomingLectureCallRingTimeout); incomingLectureCallRingTimeout = null; stopLectureRingtone();
          if (!incomingLectureCallInfo) { closeOverlay(fromPopState); return; }
          incomingLectureCallInfo = null;
          closeOverlay(fromPopState);
        }

        function incomingLectureCallHTML(){
          const info = incomingLectureCallInfo || {};
          const lecture = info.lecture || {};
          return cuIncomingHTML({
            kicker: 'Incoming session',
            name: info.className || 'Live session',
            sub: `${info.callerName || 'Your moderator'} started "${lecture.title || 'Live Session'}"`,
            avatar: info.callerPhoto ? `<img alt="Profile photo" src="${escapeHtml(info.callerPhoto)}" class="w-full h-full object-cover">` : Icon('video', 'w-14 h-14 text-gray-400'),
            declineAction: 'declineIncomingLectureCall()',
            acceptAction: 'acceptIncomingLectureCall()',
            acceptIcon: 'video',
            acceptLabel: 'Join'
          });
        }

        async function joinLiveLecture(id, classId){
          // Already in this session and just minimized: Join takes you back into it instead of
          // starting a fresh connection
          if (liveLectureState.connected && liveLectureState.lectureId === id) {
            if (lectureMinimized) resumeLecture();
            return;
          }
          const cls = lectureClassById(classId);
          if (!cls) return;
          const l = (cls.lectures || []).find(x => x.id === id);
          if (!l) return;
          // people joining a course session aren't running it, so they join as guests
          guestLectureMode = !!(cls.virtualCourseId && cls.role !== 'teacher');
          await connectLectureCall(cls.id, id);
        }


        async function connectLectureCall(classId, lectureId){
          clearLectureTimer();
          stopLectureLocalStream();
          stopLectureScreenStream();
          if (whiteboardAttachment && whiteboardAttachment.url) URL.revokeObjectURL(whiteboardAttachment.url);
          lectureAttachments.forEach(a => { if (a.url) URL.revokeObjectURL(a.url); });
          whiteboardStrokes = [];
          wbView = { x: 0, y: 0, k: 1 }; wbSel = null; wbActions = [];
          whiteboardAttachment = null;
          lectureSlides = null;
          lecturePreview = null;
          lectureMoreSheetOpen = false;
          lectureEveryoneMuted = false;
          lectureReactionsSheetOpen = false;
          lectureCommentSheetOpen = false;
          cuUnmountCommentBar();
          lectureResourcesPanelOpen = false;
          lectureFloatingReactions = [];
          lectureFloatingComments = [];
          lectureAttachments = [];
          pendingAutoOpenAttachmentId = null;
          // Students join muted by default and can unmute themselves if they want to talk or make a
          // contribution
          const cls = lectureClassById(classId);
          const joiningAsTeacher = !!(cls && cls.role === 'teacher');
          // remember that this lecture was joined, so the desktop Lectures page never auto-joins it a second time
          try { window.__lecAutoJoined = window.__lecAutoJoined || {}; window.__lecAutoJoined[lectureId] = 1; } catch (e) {}
          liveLectureState = { classId, lectureId, connected: true, seconds: 0, muted: !joiningAsTeacher, camOff: false, handRaised: false, view: 'grid', mediaError: null, screenSharing: false };
          lectureMinimized = false;
          openOverlay('lectureCall');
          joinLectureSignaling(lectureId);
          if (typeof meetingChatSubscribe === 'function') meetingChatSubscribe();
          if (joiningAsTeacher) {
            setTimeout(() => {
              if (liveLectureState.connected && liveLectureState.lectureId === lectureId && !Object.keys(lecturePresence).length) {
                pushInAppNotification('No one else yet', 'No one else has joined yet. Share the session link or add students from More.');
              }
            }, 2500);
          }

          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            try {
              try {
                lectureLocalStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
              } catch (camErr) {
                // A laptop with no (or a blocked) camera still joins with sound, so sharing the screen
                // and the whiteboard keep working
                if (camErr && camErr.name === 'NotAllowedError') throw camErr;
                lectureLocalStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                liveLectureState.camOff = true;
                try { updateLecturePresenceTrack(); } catch (e2) {}
              }
              if (liveLectureState.lectureId !== lectureId) { stopLectureLocalStream(); return; }
              applyLectureTrackStates();
              attachLocalTracksToLecturePeers();
            } catch (err) {
              liveLectureState.mediaError = (err && err.name === 'NotAllowedError') ? 'Camera/mic access was denied' : 'Camera/mic unavailable';
            }
          } else {
            liveLectureState.mediaError = 'Camera/mic not supported in this browser';
          }
          rerenderLectureScreen();

          lectureTickInterval = setInterval(() => {
            liveLectureState.seconds++;
            const timerEl = document.getElementById('lecture-call-timer');
            if (timerEl) timerEl.textContent = formatCallTime(liveLectureState.seconds);
            if (lectureMinimized) {
              updateLectureInlinePanel();
              if (typeof updateMinimizedCallBanner === 'function') updateMinimizedCallBanner();
              ensureLectureBannerObserver();
              syncLectureBannerVisibility();
            }
          }, 1000);
        }

        function checkPendingLectureLinkJoin(){
          let raw;
          try {
            raw = new URLSearchParams(window.location.search || '').get('joinLecture');
          } catch (err) { return; }
          if (!raw) return;
          history.replaceState(null, '', window.location.pathname);
          const sep = raw.lastIndexOf(':');   // course:<id>:<session>
          if (sep === -1) return;
          const classId = raw.slice(0, sep);
          const lectureId = raw.slice(sep + 1);
          if (!classId || !lectureId) return;
          // Live sessions belong to a course: open it, then offer to join (the course page handles enrolling)
          if (classId.indexOf('course:') !== 0) { openAppAlertModal('This session is no longer available.'); return; }
          const courseId = classId.slice(7);
          let tries = 0;
          const t = setInterval(() => {
            tries++;
            const c = (allCourses || []).find(x => String(x.id) === courseId);
            if (!c) { if (tries > 40) { clearInterval(t); openAppAlertModal('This session is no longer available.'); } return; }
            clearInterval(t);
            openCourseDetail(c.id);
            const l = (c.liveSessions || []).find(x => x.id === lectureId);
            if (!l) { openAppAlertModal('This session has ended.'); return; }
            if (l.status !== 'live') return;
            if (canManageCourse(c) || enrolledCourseIds.includes(c.id)) openAppConfirmModal('Join the live session?', l.title || c.title, 'Join', () => joinLiveLecture(l.id, classId), 'video');
          }, 500);
        }

        // ---- Lecture controls (mic/camera/hand raise/sheets) ----
        function applyLectureTrackStates(){
          if (!lectureLocalStream) return;
          lectureLocalStream.getAudioTracks().forEach(t => t.enabled = !liveLectureState.muted);
          lectureLocalStream.getVideoTracks().forEach(t => t.enabled = !liveLectureState.camOff);
        }

        function stopLectureLocalStream(){
          if (lectureLocalStream) {
            lectureLocalStream.getTracks().forEach(t => t.stop());
            lectureLocalStream = null;
          }
        }

        function stopLectureScreenStream(){
          if (lectureScreenStream) {
            lectureScreenStream.getTracks().forEach(t => t.stop());
            lectureScreenStream = null;
          }
          liveLectureState.screenSharing = false;
        }


        function toggleLectureControl(key){
          liveLectureState[key] = !liveLectureState[key];
          applyLectureTrackStates();
          if (key === 'camOff' && liveLectureState.view === 'grid') {
            const media = document.getElementById('lecture-local-media');
            if (media) media.innerHTML = lectureLocalMediaHTML();
            attachLectureMedia();
          }
          updateLectureLocalBadges();
          updateLectureControlBarButtons();
          updateLecturePresenceTrack();
        }

        async function flipLectureCamera(){
          if (!lectureLocalStream || liveLectureState.camOff || liveLectureState.screenSharing) return;
          const next = liveLectureState.facing === 'environment' ? 'user' : 'environment';
          const old = lectureLocalStream.getVideoTracks()[0];
          // Release the current camera first: phones usually can't open two cameras at once
          if (old) { lectureLocalStream.removeTrack(old); old.stop(); }
          let nt = null;
          const tryGet = async c => { try { const ns = await navigator.mediaDevices.getUserMedia({ video: c, audio: false }); return ns.getVideoTracks()[0] || null; } catch (e) { return null; } };
          nt = await tryGet({ facingMode: { exact: next } }) || await tryGet({ facingMode: next });
          if (!nt) {
            // Put the previous camera back so the tile doesn't go black
            nt = await tryGet({ facingMode: liveLectureState.facing === 'environment' ? 'environment' : 'user' });
            if (typeof pushInAppNotification === 'function') pushInAppNotification('Camera', "Couldn't switch cameras on this device.");
            if (!nt) return;
          } else {
            liveLectureState.facing = (nt.getSettings && nt.getSettings().facingMode === 'environment') ? 'environment' : (nt.getSettings && nt.getSettings().facingMode === 'user' ? 'user' : next);
          }
          lectureLocalStream.addTrack(nt);
          Object.values(lecturePeerConnections).forEach(pc => {
            const sender = pc.getSenders().find(x => x.track && x.track.kind === 'video');
            if (sender) sender.replaceTrack(nt).catch(() => {});
          });
          if (typeof applyLectureTrackStates === 'function') applyLectureTrackStates();
          const v = document.getElementById('lecture-local-video');
          if (v) { v.srcObject = lectureLocalStream; v.style.transform = liveLectureState.facing === 'environment' ? 'none' : 'scaleX(-1)'; try { v.play(); } catch (e) {} }
        }

        function toggleLectureHand(){
          liveLectureState.handRaised = !liveLectureState.handRaised;
          if (liveLectureState.handRaised) {
            const id = 'r' + Date.now() + Math.random().toString(36).slice(2);
            addLectureFloatingReaction(id, 'handRaised', (profileData && profileData.name) || 'You', true);
            broadcastLectureSignal({ type: 'reaction', id, icon: 'handRaised', name: (profileData && profileData.name) || 'Someone', big: true });
          }
          updateLectureLocalBadges();
          updateLectureControlBarButtons();
          updateLecturePresenceTrack();
        }

        function updateLecturePresenceTrack(){
          if (!lectureChannel || !myLecturePeerId) return;
          lectureChannel.track({ name: (profileData && profileData.name) || 'Member', photo: (profileData && profileData.photo) || null, muted: liveLectureState.muted, camOff: liveLectureState.camOff, handRaised: liveLectureState.handRaised, isTeacher: lectureIsTeacher(), uid: lectureMyUid() });
        }

        function updateLectureLocalBadges(){
          const el = document.getElementById('lecture-local-badges');
          if (el) el.innerHTML = lectureLocalBadgesHTML();
        }

        // The five call controls, shared by the first render and by in-place updates
        function lectureCtlSpecs(){
          const st = liveLectureState;
          const isTeacher = lectureIsTeacher();
          return {
            mute: { id: 'lecture-mute-btn', onclick: "toggleLectureControl('muted')", icon: st.muted ? 'micOff' : 'mic', label: st.muted ? 'Unmute' : 'Mute', on: !!st.muted },
            cam: { id: 'lecture-cam-btn', onclick: "toggleLectureControl('camOff')", icon: st.camOff ? 'cameraOff' : 'video', label: st.camOff ? 'Start video' : 'Camera', on: !!st.camOff },
            hand: { id: 'lecture-hand-btn', onclick: 'toggleLectureHand()', icon: 'handRaised', label: st.handRaised ? 'Lower' : 'Raise', on: !!st.handRaised, title: 'Raise hand' },
            more: { id: 'lecture-more-btn', onclick: 'toggleLectureMoreSheet()', icon: 'dotsH', label: 'More', on: !!lectureMoreSheetOpen },
            end: { onclick: 'endLecture()', icon: 'phoneHangup', label: isTeacher ? 'End' : 'Leave', end: true, title: isTeacher ? 'End session' : 'Leave' },
          };
        }

        function lectureControlsHTML(){
          const c = lectureCtlSpecs();
          return `<div class="cu-bar-inner cu-pillbar">${[c.mute, c.cam, c.hand, c.more, c.end].map(cuCtlHTML).join('')}</div>`;
        }

        function updateLectureControlBarButtons(){
          const c = lectureCtlSpecs();
          cuPatchCtl('lecture-mute-btn', c.mute);
          cuPatchCtl('lecture-cam-btn', c.cam);
          cuPatchCtl('lecture-hand-btn', c.hand);
          cuPatchCtl('lecture-more-btn', c.more);
        }

        function updateLectureSheetsRegion(){
          const el = document.getElementById('lecture-sheets-region');
          if (el) el.innerHTML = lectureSheetsRegionHTML(liveLectureState.view);
          if (lectureCommentSheetOpen) cuMountCommentBar({ inputId: 'lecture-comment-input', placeholder: 'Type a comment...', onSend: 'sendLectureComment()', onClose: 'closeLectureSheets()' });
          else cuUnmountCommentBar();
          updateLectureControlBarButtons();
        }

        function toggleLectureReactionsSheet(){
          lecturePeopleSheetOpen = false;
          lectureMoreSheetOpen = false;
          lectureCommentSheetOpen = false;
          lectureReactionsSheetOpen = !lectureReactionsSheetOpen;
          updateLectureSheetsRegion();
        }

        function toggleLectureMoreSheet(){
          lecturePeopleSheetOpen = false;
          lectureReactionsSheetOpen = false;
          lectureCommentSheetOpen = false;
          lectureMoreSheetOpen = !lectureMoreSheetOpen;
          updateLectureSheetsRegion();
        }

        function toggleLectureCommentSheet(){
          lecturePeopleSheetOpen = false;
          lectureReactionsSheetOpen = false;
          lectureMoreSheetOpen = false;
          lectureCommentSheetOpen = !lectureCommentSheetOpen;
          updateLectureSheetsRegion();
          if (lectureCommentSheetOpen) setTimeout(() => { const el = document.getElementById('lecture-comment-input'); if (el) el.focus(); }, 0);
        }

        function closeLectureSheets(){
          lecturePeopleSheetOpen = false;
          lectureMoreSheetOpen = false;
          lectureReactionsSheetOpen = false;
          lectureCommentSheetOpen = false;
          updateLectureSheetsRegion();
        }

        function toggleLectureResourcesPanel(){
          if (window.innerWidth >= 1100) {
            if (rightPanelMode === 'notebook') closeRightPanel();
            else openRightPanel('notebook');
            return;
          }
          closeLectureSheets();
          lectureResourcesPanelOpen = !lectureResourcesPanelOpen;
          rerenderLectureScreen();
        }

        // ---- Live reactions + comments overlay ----
        function sendLectureReaction(icon){
          const id = 'r' + Date.now() + Math.random().toString(36).slice(2);
          addLectureFloatingReaction(id, icon, (profileData && profileData.name) || 'You');
          lectureReactionsSheetOpen = false;
          broadcastLectureSignal({ type: 'reaction', id, icon, name: (profileData && profileData.name) || 'Someone' });
        }

        function addLectureFloatingReaction(id, icon, name, big){
          lectureFloatingReactions.push({ id, icon, name, big: !!big });
          const el = document.getElementById('lecture-reactions-float');
          if (el) el.innerHTML = lectureReactionsFloatHTML();
          setTimeout(() => {
            lectureFloatingReactions = lectureFloatingReactions.filter(r => r.id !== id);
            const el2 = document.getElementById('lecture-reactions-float');
            if (el2) el2.innerHTML = lectureReactionsFloatHTML();
          }, 2400);
        }

        function lectureReactionsFloatHTML(){
          if (!lectureFloatingReactions.length) return '';
          return lectureFloatingReactions.map(r => `
            <span class="lecture-reaction-float cu-float flex items-center gap-1.5 rounded-full" style="padding:8px 12px 8px 8px;">
              ${cuEmoji(r.icon) ? `<span class="flex items-center justify-center flex-shrink-0" style="font-size:26px;line-height:1;width:32px;height:32px;">${cuEmoji(r.icon)}</span>` : `<span class="${r.big ? 'w-10 h-10' : 'w-8 h-8'} rounded-full flex items-center justify-center flex-shrink-0" style="background:${NAVY}1a;color:${NAVY};">${Icon(r.icon, r.big ? 'w-5 h-5' : 'w-4 h-4')}</span>`}
              <span class="text-xs font-semibold truncate max-w-[200px]">${escapeHtml(r.name || '')}</span>
            </span>`).join('');
        }

        function sendLectureComment(){
          const input = document.getElementById('lecture-comment-input');
          const text = input ? input.value.trim() : '';
          if (!text) return;
          if (input) input.value = '';
          const id = 'c' + Date.now() + Math.random().toString(36).slice(2);
          addLectureFloatingComment(id, text, (profileData && profileData.name) || 'You');
          lectureCommentSheetOpen = false;
          updateLectureSheetsRegion();
          broadcastLectureSignal({ type: 'comment', id, text, name: (profileData && profileData.name) || 'Someone' });
        }

        function addLectureFloatingComment(id, text, name){
          lectureFloatingComments.push({ id, text, name });
          const el = document.getElementById('lecture-comments-float');
          if (el) el.innerHTML = lectureCommentsFloatHTML();
          setTimeout(() => {
            lectureFloatingComments = lectureFloatingComments.filter(c => c.id !== id);
            const el2 = document.getElementById('lecture-comments-float');
            if (el2) el2.innerHTML = lectureCommentsFloatHTML();
          }, 6000);
        }

        function lectureCommentsFloatHTML(){
          if (!lectureFloatingComments.length) return '';
          return lectureFloatingComments.map(c => `
            <span class="lecture-reaction-float cu-float flex items-start gap-1.5 rounded-2xl" style="max-width:220px;padding:10px;">
              <span class="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold" style="background:${NAVY};">${escapeHtml((c.name || '?').slice(0,1).toUpperCase())}</span>
              <span class="min-w-0">
                <span class="block text-[11px] font-bold truncate">${escapeHtml(c.name || '')}</span>
                <span class="block text-xs break-words" style="opacity:.8;">${escapeHtml(c.text || '')}</span>
              </span>
            </span>`).join('');
        }

        // ---- Lecture stage/view rendering (grid, whiteboard, present) ----
        function setLectureView(view){
          liveLectureState.view = view;
          rerenderLectureScreen();
        }

        function toggleLectureWhiteboard(){
          if (!lectureIsTeacher()) return;
          closeLectureSheets();
          const nextView = liveLectureState.view === 'whiteboard' ? 'grid' : 'whiteboard';
          setLectureView(nextView);
          broadcastLectureSignal({ type: 'view', view: nextView, strokes: wbCompactStrokes() });
          lectureWbResyncSet(nextView === 'whiteboard');
        }

        function toggleLectureScreenShare(){
          if (!lectureIsTeacher()) return;
          closeLectureSheets();
          if (liveLectureState.screenSharing) {
            stopLectureScreenShare_user();
          } else {
            startLectureScreenShare();
          }
        }

        function lectureSenderIsVideo(pc, sender){
          try { const t = pc.getTransceivers().find(x => x.sender === sender); return !!(t && t.receiver && t.receiver.track && t.receiver.track.kind === 'video'); } catch (e) { return false; }
        }

        async function startLectureScreenShare(){
          if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
            openAppAlertModal('Screen sharing is not supported in this browser.');
            return;
          }
          let stream;
          try {
            stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
          } catch (err) {
            return; // user cancelled the share picker
          }
          lectureScreenStream = stream;
          liveLectureState.screenSharing = true;
          const screenTrack = stream.getVideoTracks()[0];
          if (screenTrack) {
            screenTrack.onended = () => stopLectureScreenShare_user();
            try { screenTrack.contentHint = 'detail'; } catch (e) {}
            Object.values(lecturePeerConnections).forEach(pc => {
              const vSender = pc.getSenders().find(s => s.track && s.track.kind === 'video') || pc.getSenders().find(s => !s.track && lectureSenderIsVideo(pc, s));
              if (vSender) { vSender.replaceTrack(screenTrack).catch(() => {}); }
              else { try { pc.addTrack(screenTrack, lectureScreenStream); } catch (e) {} }
            });
          }
          broadcastLectureSignal({ type: 'screen-share', active: true });
          rerenderLectureScreen();
          updateLectureControlBarButtons();
        }

        function stopLectureScreenShare_user(){
          stopLectureScreenStream();
          const cameraTrack = lectureLocalStream ? lectureLocalStream.getVideoTracks()[0] : null;
          Object.values(lecturePeerConnections).forEach(pc => {
            const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video') || pc.getSenders().find(s => !s.track && lectureSenderIsVideo(pc, s));
            if (sender) sender.replaceTrack(cameraTrack || null).catch(() => {});
          });
          broadcastLectureSignal({ type: 'screen-share', active: false });
          rerenderLectureScreen();
          updateLectureControlBarButtons();
        }


        // ====================================================================================
        // PowerPoint (.pptx) drawn right in the browser: pictures, shapes, colours, backgrounds, tables
        // and text where the author placed them. No server and no conversion service needed.
        // pptxParseDeck(zip) -> { w, h, slides: [{ title, bullets, html, bg }] }
        // ====================================================================================
        function pptxEsc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
        function pptxKids(el, tag){ return el ? Array.prototype.filter.call(el.children, c => c.tagName === tag) : []; }
        function pptxKid(el, tag){ return pptxKids(el, tag)[0] || null; }
        function pptxNum(el, attr, dflt){ const v = el ? el.getAttribute(attr) : null; return (v == null || v === '' || isNaN(+v)) ? dflt : +v; }
        function pptxResolvePath(dir, target){
          const parts = (target.charAt(0) === '/' ? target.slice(1) : dir + target).split('/'), out = [];
          parts.forEach(p => { if (p === '..') out.pop(); else if (p !== '.' && p !== '') out.push(p); });
          return out.join('/');
        }

        function pptxRgbToHsl(r, g, b){
          r /= 255; g /= 255; b /= 255;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
          if (mx !== mn) {
            const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
            h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
          }
          return [h, s, l];
        }
        function pptxHslToRgb(h, s, l){
          if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
          const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
          const f = t => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1/6 ? p + (q - p) * 6 * t : t < 1/2 ? q : t < 2/3 ? p + (q - p) * (2/3 - t) * 6 : p; };
          return [Math.round(f(h + 1/3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1/3) * 255)];
        }

        // A colour element (srgbClr / schemeClr / sysClr / prstClr) inside `parent` -> a CSS colour
        function pptxColor(parent, ctx){
          if (!parent) return null;
          const c = Array.prototype.find.call(parent.children, k => /^a:(srgbClr|schemeClr|sysClr|prstClr)$/.test(k.tagName));
          if (!c) return null;
          let hex = '000000';
          if (c.tagName === 'a:srgbClr') hex = c.getAttribute('val') || '000000';
          else if (c.tagName === 'a:sysClr') hex = c.getAttribute('lastClr') || '000000';
          else if (c.tagName === 'a:prstClr') hex = ({ black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080' })[c.getAttribute('val')] || '000000';
          else {
            let v = c.getAttribute('val') || 'tx1';
            if (v === 'phClr') v = 'tx1';
            v = (ctx.clrMap && ctx.clrMap[v]) || v;
            hex = (ctx.theme && ctx.theme[v]) || '000000';
          }
          if (!/^[0-9a-fA-F]{6}$/.test(hex)) hex = '000000';
          let r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16), alpha = 1;
          Array.prototype.forEach.call(c.children, m => {
            const val = pptxNum(m, 'val', 0) / 100000;
            if (m.tagName === 'a:alpha') alpha = val;
            else if (m.tagName === 'a:lumMod' || m.tagName === 'a:lumOff') {
              const hsl = pptxRgbToHsl(r, g, b);
              hsl[2] = m.tagName === 'a:lumMod' ? Math.min(1, hsl[2] * val) : Math.min(1, hsl[2] + val);
              [r, g, b] = pptxHslToRgb(hsl[0], hsl[1], hsl[2]);
            } else if (m.tagName === 'a:tint') { r = Math.round(r + (255 - r) * (1 - val)); g = Math.round(g + (255 - g) * (1 - val)); b = Math.round(b + (255 - b) * (1 - val)); }
            else if (m.tagName === 'a:shade') { r = Math.round(r * val); g = Math.round(g * val); b = Math.round(b * val); }
          });
          return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
        }

        // Fill of a shape/background as CSS (solid, gradient, picture) or null
        function pptxFillCss(holder, ctx, rels){
          if (!holder) return null;
          const solid = pptxKid(holder, 'a:solidFill');
          if (solid) return pptxColor(solid, ctx);
          const grad = pptxKid(holder, 'a:gradFill');
          if (grad) {
            const stops = pptxKids(pptxKid(grad, 'a:gsLst'), 'a:gs').map(gs => ({ pos: pptxNum(gs, 'pos', 0) / 1000, col: pptxColor(gs, ctx) })).filter(s => s.col);
            if (stops.length) {
              const lin = pptxKid(grad, 'a:lin');
              const ang = lin ? (pptxNum(lin, 'ang', 0) / 60000 + 90) : 180;
              return stops.length === 1 ? stops[0].col : `linear-gradient(${ang}deg, ${stops.map(s => s.col + ' ' + s.pos + '%').join(', ')})`;
            }
          }
          const blip = pptxKid(holder, 'a:blipFill');
          if (blip && rels) {
            const b = pptxKid(blip, 'a:blip'); const rid = b && b.getAttribute('r:embed');
            const url = rid && rels[rid] && ctx.imageUrl(rels[rid].target);
            if (url) return `url(${url}) center/cover no-repeat`;
          }
          return null;
        }

        // Look up a text property through shape -> layout -> master -> default styles
        function pptxLvlProps(chain, lvl){
          const out = {};
          for (let i = chain.length - 1; i >= 0; i--) {         // from the most general to the most specific
            const lst = chain[i]; if (!lst) continue;
            const p = pptxKid(lst, 'a:lvl' + lvl + 'pPr'); if (!p) continue;
            ['algn', 'marL', 'indent'].forEach(a => { if (p.hasAttribute(a)) out[a] = p.getAttribute(a); });
            const bn = pptxKid(p, 'a:buNone'), bc = pptxKid(p, 'a:buChar'), ba = pptxKid(p, 'a:buAutoNum');
            if (bn) { out.bu = null; } else if (bc) { out.bu = bc.getAttribute('char') || '•'; } else if (ba) { out.bu = '#'; }
            const ls = pptxKid(p, 'a:lnSpc'); if (ls) { const pct = pptxKid(ls, 'a:spcPct'); if (pct) out.lnSpc = pptxNum(pct, 'val', 100000) / 100000; }
            const d = pptxKid(p, 'a:defRPr');
            if (d) {
              if (d.hasAttribute('sz')) out.sz = pptxNum(d, 'sz', 1800);
              if (d.hasAttribute('b')) out.b = d.getAttribute('b') === '1';
              if (d.hasAttribute('i')) out.i = d.getAttribute('i') === '1';
              const lat = pptxKid(d, 'a:latin'); if (lat && lat.getAttribute('typeface')) out.font = lat.getAttribute('typeface');
              if (pptxKid(d, 'a:solidFill')) out.fillEl = pptxKid(d, 'a:solidFill');
            }
          }
          return out;
        }

        // Paragraphs of a text body -> HTML. `chain` = list-style elements, most specific first.
        function pptxTextHtml(txBody, chain, ctx, phType){
          const bodyPr = pptxKid(txBody, 'a:bodyPr');
          const fa = bodyPr && pptxKid(bodyPr, 'a:normAutofit');
          const fontScale = fa ? (pptxNum(fa, 'fontScale', 100000) / 100000) : 1;
          const W = ctx.w;
          const dflt = (phType === 'title' || phType === 'ctrTitle') ? 4400 : (phType === 'subTitle' ? 3200 : (phType === 'body' ? 2800 : 1800));
          const styleChain = [pptxKid(txBody, 'a:lstStyle')].concat(chain);
          let counter = {}; let out = '';
          pptxKids(txBody, 'a:p').forEach(p => {
            const pPr = pptxKid(p, 'a:pPr');
            const lvl = Math.min(8, (pPr ? pptxNum(pPr, 'lvl', 0) : 0)) + 1;
            const base = pptxLvlProps(styleChain, lvl);
            const props = {};
            Object.keys(base).forEach(k => { props[k] = base[k]; });
            // paragraph-level overrides
            if (pPr) {
              ['algn', 'marL', 'indent'].forEach(a => { if (pPr.hasAttribute(a)) props[a] = pPr.getAttribute(a); });
              if (pptxKid(pPr, 'a:buNone')) props.bu = null;
              const bc = pptxKid(pPr, 'a:buChar'); if (bc) props.bu = bc.getAttribute('char') || '•';
              if (pptxKid(pPr, 'a:buAutoNum')) props.bu = '#';
              const ls = pptxKid(pPr, 'a:lnSpc'); if (ls) { const pct = pptxKid(ls, 'a:spcPct'); if (pct) props.lnSpc = pptxNum(pct, 'val', 100000) / 100000; }
            }
            const spcBef = pPr && pptxKid(pPr, 'a:spcBef') && pptxKid(pptxKid(pPr, 'a:spcBef'), 'a:spcPts');
            const spcPts = spcBef ? pptxNum(spcBef, 'val', 0) / 100 : 0;
            let runs = '', plain = '', maxSz = 0;
            Array.prototype.forEach.call(p.children, node => {
              if (node.tagName === 'a:br') { runs += '<br>'; return; }
              if (node.tagName !== 'a:r' && node.tagName !== 'a:fld') return;
              const t = pptxKid(node, 'a:t'); const text = t ? t.textContent : '';
              if (!text) return;
              const rPr = pptxKid(node, 'a:rPr');
              let sz = rPr && rPr.hasAttribute('sz') ? pptxNum(rPr, 'sz', 1800) : (props.sz || dflt);
              sz = sz * fontScale; if (sz > maxSz) maxSz = sz;
              const b = rPr && rPr.hasAttribute('b') ? rPr.getAttribute('b') === '1' : !!props.b;
              const it = rPr && rPr.hasAttribute('i') ? rPr.getAttribute('i') === '1' : !!props.i;
              const u = rPr && rPr.getAttribute('u') && rPr.getAttribute('u') !== 'none';
              let col = rPr ? pptxColor(pptxKid(rPr, 'a:solidFill'), ctx) : null;
              if (!col && ctx.shapeFontColor) col = ctx.shapeFontColor;
              if (!col && props.fillEl) col = pptxColor(props.fillEl, ctx);
              if (!col) col = ctx.defaultText;
              const lat = rPr && pptxKid(rPr, 'a:latin'); let font = lat && lat.getAttribute('typeface') || props.font || '';
              if (/^\+/.test(font)) font = '';
              const css = `font-size:${(sz * 12700 / W).toFixed(3)}cqw;${b ? 'font-weight:700;' : ''}${it ? 'font-style:italic;' : ''}${u ? 'text-decoration:underline;' : ''}color:${col};${font ? `font-family:'${pptxEsc(font)}',Arial,Helvetica,sans-serif;` : ''}`;
              runs += `<span style="${css}">${pptxEsc(text)}</span>`; plain += text;
            });
            const endSz = (pPr && pptxKid(p, 'a:endParaRPr') && pptxNum(pptxKid(p, 'a:endParaRPr'), 'sz', 0)) || 0;
            if (!plain.trim() && !runs.includes('<br>')) {      // empty line keeps its height
              const sz = (endSz || props.sz || dflt) * fontScale;
              out += `<div style="height:${(sz * 12700 / W * 1.2).toFixed(3)}cqw"></div>`; return;
            }
            const algn = ({ l: 'left', ctr: 'center', r: 'right', just: 'justify' })[props.algn] || 'left';
            let bullet = '', pad = 0, indent = 0;
            const marL = props.marL != null ? +props.marL : 0, ind = props.indent != null ? +props.indent : 0;
            if (props.bu) {
              pad = marL || 342900; indent = ind || -342900;
              if (props.bu === '#') { counter[lvl] = (counter[lvl] || 0) + 1; bullet = counter[lvl] + '.'; }
              else bullet = props.bu === '§' || props.bu === 'Ø' || props.bu === 'ü' || props.bu === 'Ø' ? '•' : props.bu;
              bullet += '\u00a0';
            } else { pad = marL; indent = ind; }
            const mSz = (maxSz || props.sz || dflt) * fontScale;
            out += `<div style="text-align:${algn};padding-left:${(pad * 100 / W).toFixed(3)}cqw;text-indent:${(indent * 100 / W).toFixed(3)}cqw;line-height:${props.lnSpc ? (props.lnSpc * 1.2).toFixed(2) : '1.2'};margin-top:${(spcPts * 12700 / W * 100).toFixed(3)}cqw;font-size:${(mSz * 12700 / W).toFixed(3)}cqw;">${bullet ? `<span style="font-size:inherit;color:inherit">${pptxEsc(bullet)}</span>` : ''}${runs}</div>`;
          });
          return out;
        }

        // Find a placeholder (by type / idx) in a layout or master tree to inherit position and text style
        function pptxFindPlaceholder(tree, ph){
          if (!tree || !ph) return null;
          const type = ph.getAttribute('type'), idx = ph.getAttribute('idx');
          const shapes = Array.prototype.filter.call(tree.getElementsByTagName('p:sp'), sp => pptxKid(pptxKid(pptxKid(sp, 'p:nvSpPr'), 'p:nvPr'), 'p:ph'));
          const phOf = sp => pptxKid(pptxKid(pptxKid(sp, 'p:nvSpPr'), 'p:nvPr'), 'p:ph');
          let hit = idx != null ? shapes.find(sp => phOf(sp).getAttribute('idx') === idx) : null;
          if (!hit && type) hit = shapes.find(sp => phOf(sp).getAttribute('type') === type);
          if (!hit && !type) hit = shapes.find(sp => !phOf(sp).getAttribute('type') || phOf(sp).getAttribute('type') === 'body');
          if (!hit && (type === 'ctrTitle')) hit = shapes.find(sp => phOf(sp).getAttribute('type') === 'title');
          if (!hit && (type === 'subTitle')) hit = shapes.find(sp => phOf(sp).getAttribute('type') === 'body');
          return hit;
        }

        function pptxXfrm(el){
          if (!el) return null;
          const off = pptxKid(el, 'a:off'), ext = pptxKid(el, 'a:ext');
          if (!off || !ext) return null;
          return { x: pptxNum(off, 'x', 0), y: pptxNum(off, 'y', 0), w: pptxNum(ext, 'cx', 0), h: pptxNum(ext, 'cy', 0), rot: pptxNum(el, 'rot', 0) / 60000, flipH: el.getAttribute('flipH') === '1', flipV: el.getAttribute('flipV') === '1', el };
        }

        // Turns a shape tree into absolutely-positioned HTML. T maps child coordinates to slide EMU.
        function pptxRenderTree(tree, ctx, rels, T, parts, opts){
          let html = '';
          Array.prototype.forEach.call(tree.children, node => {
            const tag = node.tagName;
            if (tag === 'p:grpSp') {
              const gx = pptxXfrm(pptxKid(pptxKid(node, 'p:grpSpPr'), 'a:xfrm'));
              let T2 = T;
              if (gx) {
                const chOff = pptxKid(gx.el, 'a:chOff'), chExt = pptxKid(gx.el, 'a:chExt');
                const cx = pptxNum(chExt, 'cx', gx.w) || gx.w || 1, cy = pptxNum(chExt, 'cy', gx.h) || gx.h || 1;
                const sx = gx.w / cx, sy = gx.h / cy;
                T2 = { ox: T.ox + (gx.x - pptxNum(chOff, 'x', 0) * sx) * T.sx, oy: T.oy + (gx.y - pptxNum(chOff, 'y', 0) * sy) * T.sy, sx: T.sx * sx, sy: T.sy * sy };
              }
              html += pptxRenderTree(node, ctx, rels, T2, parts, opts);
              return;
            }
            if (tag !== 'p:sp' && tag !== 'p:pic' && tag !== 'p:cxnSp' && tag !== 'p:graphicFrame') return;
            const nv = pptxKid(node, tag === 'p:sp' ? 'p:nvSpPr' : tag === 'p:pic' ? 'p:nvPicPr' : tag === 'p:cxnSp' ? 'p:nvCxnSpPr' : 'p:nvGraphicFramePr');
            const cNvPr = pptxKid(nv, 'p:cNvPr');
            if (cNvPr && cNvPr.getAttribute('hidden') === '1') return;
            const ph = pptxKid(pptxKid(nv, 'p:nvPr'), 'p:ph');
            if (opts.skipPlaceholders && ph) return;
            if (ph && (ph.getAttribute('type') === 'sldNum' || ph.getAttribute('type') === 'dt' || ph.getAttribute('type') === 'ftr') && opts.hideFooters) return;
            const spPr = pptxKid(node, tag === 'p:graphicFrame' ? 'p:xfrm' : 'p:spPr');
            let xf = tag === 'p:graphicFrame' ? (function(){ const x = spPr; if (!x) return null; const o = pptxKid(x, 'a:off'), e = pptxKid(x, 'a:ext'); return o && e ? { x: pptxNum(o, 'x', 0), y: pptxNum(o, 'y', 0), w: pptxNum(e, 'cx', 0), h: pptxNum(e, 'cy', 0), rot: 0, flipH: false, flipV: false } : null; })() : pptxXfrm(pptxKid(spPr, 'a:xfrm'));
            let phLayout = null, phMaster = null;
            if (ph) {
              phLayout = pptxFindPlaceholder(opts.layoutDoc, ph); phMaster = pptxFindPlaceholder(opts.masterDoc, ph);
              if (!xf) xf = pptxXfrm(pptxKid(pptxKid(phLayout, 'p:spPr'), 'a:xfrm')) || pptxXfrm(pptxKid(pptxKid(phMaster, 'p:spPr'), 'a:xfrm'));
            }
            if (!xf) return;
            const X = T.ox + xf.x * T.sx, Y = T.oy + xf.y * T.sy, Wd = xf.w * T.sx, Ht = xf.h * T.sy;
            const pct = (v, tot) => (v / tot * 100).toFixed(3) + '%';
            let style = `position:absolute;left:${pct(X, ctx.w)};top:${pct(Y, ctx.h)};width:${pct(Wd, ctx.w)};height:${pct(Ht, ctx.h)};box-sizing:border-box;`;
            const tf = [];
            if (xf.rot) tf.push(`rotate(${xf.rot}deg)`);
            if (xf.flipH) tf.push('scaleX(-1)'); if (xf.flipV) tf.push('scaleY(-1)');
            if (tf.length) style += `transform:${tf.join(' ')};`;

            if (tag === 'p:pic') {
              const blip = pptxKid(pptxKid(node, 'p:blipFill'), 'a:blip'); const rid = blip && blip.getAttribute('r:embed');
              const url = rid && rels[rid] && ctx.imageUrl(rels[rid].target);
              if (!url) return;
              const src = pptxKid(pptxKid(node, 'p:blipFill'), 'a:srcRect');
              const l = pptxNum(src, 'l', 0) / 100000, t = pptxNum(src, 't', 0) / 100000, r = pptxNum(src, 'r', 0) / 100000, b = pptxNum(src, 'b', 0) / 100000;
              const geom = pptxKid(spPr, 'a:prstGeom'); const round = geom && geom.getAttribute('prst') === 'ellipse' ? 'border-radius:50%;' : '';
              if (l || t || r || b) {
                const iw = 100 / Math.max(0.05, 1 - l - r), ih = 100 / Math.max(0.05, 1 - t - b);
                html += `<div style="${style}overflow:hidden;${round}"><img src="${url}" style="position:absolute;max-width:none;width:${iw.toFixed(2)}%;height:${ih.toFixed(2)}%;left:${(-l * iw).toFixed(2)}%;top:${(-t * ih).toFixed(2)}%;" alt=""></div>`;
              } else html += `<div style="${style}overflow:hidden;${round}"><img src="${url}" style="width:100%;height:100%;object-fit:fill;display:block" alt=""></div>`;
              return;
            }

            if (tag === 'p:graphicFrame') {
              const tbl = node.getElementsByTagName('a:tbl')[0];
              if (!tbl) return;                                   // charts / SmartArt are not drawn
              const cols = pptxKids(pptxKid(tbl, 'a:tblGrid'), 'a:gridCol').map(g => pptxNum(g, 'w', 0));
              const totalW = cols.reduce((a, b) => a + b, 0) || 1;
              let rowsHtml = '';
              pptxKids(tbl, 'a:tr').forEach(tr => {
                const rowH = pptxNum(tr, 'h', 0); let cells = '', ci = 0;
                pptxKids(tr, 'a:tc').forEach(tc => {
                  const span = pptxNum(tc, 'gridSpan', 1);
                  if (tc.getAttribute('hMerge') === '1' || tc.getAttribute('vMerge') === '1') { ci++; return; }
                  const tcPr = pptxKid(tc, 'a:tcPr'); const fill = pptxFillCss(tcPr, ctx, rels);
                  const body = pptxKid(tc, 'a:txBody');
                  cells += `<td colspan="${span}" style="border:0.08cqw solid rgba(128,128,128,.55);padding:0.4cqw 0.7cqw;vertical-align:middle;${fill ? `background:${fill};` : ''}">${body ? pptxTextHtml(body, [], ctx, 'tbl') : ''}</td>`;
                  ci += span;
                });
                rowsHtml += `<tr style="height:${(rowH / ctx.h * 100 * (ctx.h / ctx.w)).toFixed(3)}cqw">${cells}</tr>`;
              });
              html += `<div style="${style}overflow:hidden"><table style="width:100%;border-collapse:collapse;table-layout:fixed"><colgroup>${cols.map(c => `<col style="width:${(c / totalW * 100).toFixed(2)}%">`).join('')}</colgroup>${rowsHtml}</table></div>`;
              return;
            }

            // lines / connectors
            const geom = pptxKid(spPr, 'a:prstGeom'); const prst = geom ? geom.getAttribute('prst') : 'rect';
            const ln = pptxKid(spPr, 'a:ln');
            let lineCol = ln && pptxKid(ln, 'a:solidFill') ? pptxColor(pptxKid(ln, 'a:solidFill'), ctx) : null;
            const styleEl = pptxKid(node, 'p:style');
            if (!lineCol && !(ln && pptxKid(ln, 'a:noFill')) && styleEl) lineCol = pptxColor(pptxKid(styleEl, 'a:lnRef'), ctx);
            const lnW = ln && ln.hasAttribute('w') ? pptxNum(ln, 'w', 12700) : (lineCol ? 12700 : 0);
            if (tag === 'p:cxnSp' || prst === 'line' || prst === 'straightConnector1') {
              if (!lineCol) lineCol = ctx.defaultText;
              const thick = Math.max(lnW, 9525) * T.sx;
              if (Wd >= Ht) html += `<div style="${style.replace(/height:[^;]+;/, `height:${pct(thick, ctx.h)};`)}background:${lineCol};"></div>`;
              else html += `<div style="${style.replace(/width:[^;]+;/, `width:${pct(thick, ctx.w)};`)}background:${lineCol};"></div>`;
              return;
            }

            // shapes with optional fill, outline and text
            let fill = null;
            if (spPr && pptxKid(spPr, 'a:noFill')) fill = null;
            else { fill = pptxFillCss(spPr, ctx, rels); if (!fill && styleEl && !ph) { const fr = pptxKid(styleEl, 'a:fillRef'); if (fr && pptxNum(fr, 'idx', 0) > 0) fill = pptxColor(fr, ctx); } }
            if (fill) style += `background:${fill};`;
            if (lineCol && lnW) style += `border:${Math.max(0.05, lnW / ctx.w * 100).toFixed(3)}cqw solid ${lineCol};`;
            if (prst === 'ellipse') style += 'border-radius:50%;';
            else if (prst === 'roundRect') style += 'border-radius:12%;';
            const txBody = pptxKid(node, 'p:txBody');
            let inner = '';
            if (txBody) {
              const phType = ph ? (ph.getAttribute('type') || 'body') : null;
              let chain = [];
              [phLayout, phMaster].forEach(src => { if (src) chain.push(pptxKid(pptxKid(src, 'p:txBody'), 'a:lstStyle')); });
              let styleKey = (phType === 'title' || phType === 'ctrTitle') ? 'p:titleStyle' : (ph ? 'p:bodyStyle' : 'p:otherStyle');
              if (ctx.txStyles) chain.push(pptxKid(ctx.txStyles, styleKey));
              chain = chain.filter(Boolean);
              const bodyPr = pptxKid(txBody, 'a:bodyPr') || pptxKid(pptxKid(phLayout, 'p:txBody'), 'a:bodyPr') || pptxKid(pptxKid(phMaster, 'p:txBody'), 'a:bodyPr');
              const ownPr = pptxKid(txBody, 'a:bodyPr');
              const anchor = (ownPr && ownPr.getAttribute('anchor')) || (bodyPr && bodyPr.getAttribute('anchor')) || 't';
              const ins = a => { const v = (ownPr && ownPr.hasAttribute(a)) ? pptxNum(ownPr, a, 0) : (bodyPr && bodyPr.hasAttribute(a) ? pptxNum(bodyPr, a, 0) : (a === 'lIns' || a === 'rIns' ? 91440 : 45720)); return (v / ctx.w * 100).toFixed(3) + 'cqw'; };
              // a shape's own style can set its text colour (e.g. white on a blue box)
              const savedDefault = ctx.defaultText;
              const fontRef = styleEl && pptxKid(styleEl, 'a:fontRef'); const fontRefCol = fontRef && pptxColor(fontRef, ctx);
              ctx.shapeFontColor = (fontRefCol && !ph) ? fontRefCol : null;
              const textHtml = pptxTextHtml(txBody, chain, ctx, phType);
              ctx.shapeFontColor = null; ctx.defaultText = savedDefault;
              if (textHtml.replace(/<[^>]*>/g, '').trim() || textHtml.indexOf('height:') !== -1) {
                inner = `<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:${anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start'};padding:${ins('tIns')} ${ins('rIns')} ${ins('bIns')} ${ins('lIns')};overflow:hidden;word-wrap:break-word;">${textHtml}</div>`;
                if (ph && opts.plainParts) opts.plainParts.push({ type: ph.getAttribute('type') || 'body', text: textHtml.replace(/<\/div>/g, '\n').replace(/<[^>]*>/g, '').replace(/^[•\-–▪■◦]\u00a0/gm, '').replace(/\u00a0/g, ' ') });
              }
            }
            if (fill || (lineCol && lnW) || inner) html += `<div style="${style}">${inner}</div>`;
          });
          return html;
        }

        async function pptxParseDeck(zip){
          const parser = new DOMParser();
          const readXml = async p => { const f = zip.file(p); return f ? parser.parseFromString(await f.async('text'), 'application/xml') : null; };
          const relsOf = async p => {
            const dir = p.replace(/[^/]+$/, ''), name = p.split('/').pop();
            const doc = await readXml(dir + '_rels/' + name + '.rels'); const map = {};
            if (doc) Array.prototype.forEach.call(doc.getElementsByTagName('Relationship'), r => {
              map[r.getAttribute('Id')] = { target: pptxResolvePath(dir, r.getAttribute('Target') || ''), type: (r.getAttribute('Type') || '').split('/').pop() };
            });
            return map;
          };
          const pres = await readXml('ppt/presentation.xml');
          const sz = pres && pres.getElementsByTagName('p:sldSz')[0];
          const W = pptxNum(sz, 'cx', 12192000), H = pptxNum(sz, 'cy', 6858000);
          const presRels = await relsOf('ppt/presentation.xml');
          let slidePaths = [];
          if (pres) Array.prototype.forEach.call(pres.getElementsByTagName('p:sldId'), s => { const r = presRels[s.getAttribute('r:id')]; if (r) slidePaths.push(r.target); });
          if (!slidePaths.length) slidePaths = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/slide(\d+)\./)[1]) - parseInt(b.match(/slide(\d+)\./)[1]));
          // images become blob URLs (cached so a logo used on every slide is read once)
          const imgCache = {}; const imgPending = {};
          const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };
          const images = {};
          const wantImage = path => { const ext = (path.split('.').pop() || '').toLowerCase(); if (!MIME[ext] || !zip.file(path)) return null; if (!(path in imgCache)) imgCache[path] = null, imgPending[path] = true; return path; };
          const slidesRaw = [];
          const themeCache = {}, masterCache = {};
          for (const sp of slidePaths) {
            try {
              const sdoc = await readXml(sp); const srels = await relsOf(sp);
              const layoutRel = Object.keys(srels).map(k => srels[k]).find(r => r.type === 'slideLayout');
              const layoutPath = layoutRel && layoutRel.target;
              const layoutDoc = layoutPath ? await readXml(layoutPath) : null; const lrels = layoutPath ? await relsOf(layoutPath) : {};
              const masterRel = Object.keys(lrels).map(k => lrels[k]).find(r => r.type === 'slideMaster');
              const masterPath = masterRel && masterRel.target;
              if (masterPath && !masterCache[masterPath]) {
                const mdoc = await readXml(masterPath); const mrels = await relsOf(masterPath);
                const themeRel = Object.keys(mrels).map(k => mrels[k]).find(r => r.type === 'theme');
                const theme = {};
                if (themeRel) {
                  const tdoc = await readXml(themeRel.target); const cs = tdoc && tdoc.getElementsByTagName('a:clrScheme')[0];
                  if (cs) Array.prototype.forEach.call(cs.children, c => { const n = c.tagName.replace('a:', ''); const k = c.firstElementChild; if (k) theme[n] = k.getAttribute('val') && k.tagName === 'a:srgbClr' ? k.getAttribute('val') : (k.getAttribute('lastClr') || '000000'); });
                }
                const cm = mdoc && mdoc.getElementsByTagName('p:clrMap')[0]; const clrMap = {};
                if (cm) Array.prototype.forEach.call(cm.attributes, a => { clrMap[a.name] = a.value; });
                if (!Object.keys(clrMap).length) Object.assign(clrMap, { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' });
                masterCache[masterPath] = { doc: mdoc, rels: mrels, theme, clrMap, txStyles: mdoc && mdoc.getElementsByTagName('p:txStyles')[0] };
              }
              slidesRaw.push({ sp, sdoc, srels, layoutDoc, lrels, master: masterPath ? masterCache[masterPath] : null });
            } catch (e) { slidesRaw.push({ sp, sdoc: null }); }
          }
          // Build every slide's HTML (collecting image paths), then load the images, then swap in blob URLs
          const slides = [];
          for (const raw of slidesRaw) {
            const slide = { title: '', bullets: [], html: '', bg: '#ffffff' };
            try {
              const master = raw.master || { doc: null, rels: {}, theme: {}, clrMap: { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' }, txStyles: null };
              const ctx = { w: W, h: H, theme: master.theme, clrMap: master.clrMap, txStyles: master.txStyles, defaultText: '#000000',
                imageUrl: path => { const p = wantImage(path); return p ? '\u0001IMG:' + p + '\u0001' : null; } };
              const dk = master.theme[master.clrMap.tx1 || 'dk1']; if (dk && /^[0-9a-fA-F]{6}$/.test(dk)) ctx.defaultText = '#' + dk;
              const opts0 = { layoutDoc: raw.layoutDoc, masterDoc: master.doc };
              const identity = { ox: 0, oy: 0, sx: 1, sy: 1 };
              // background: slide, then layout, then master
              let bg = null;
              const bgOf = (doc, rels) => { const b = doc && doc.getElementsByTagName('p:bg')[0]; if (!b) return null; const bp = pptxKid(b, 'p:bgPr'); if (bp) return pptxFillCss(bp, ctx, rels); const ref = pptxKid(b, 'p:bgRef'); return ref ? pptxColor(ref, ctx) : null; };
              bg = bgOf(raw.sdoc, raw.srels) || bgOf(raw.layoutDoc, raw.lrels) || bgOf(master.doc, master.rels) || '#ffffff';
              slide.bg = bg;
              let html = '';
              const showMaster = !(raw.sdoc && raw.sdoc.documentElement.getAttribute('showMasterSp') === '0');
              const layoutShowsMaster = !(raw.layoutDoc && raw.layoutDoc.documentElement.getAttribute('showMasterSp') === '0');
              if (showMaster && layoutShowsMaster && master.doc) { const t = master.doc.getElementsByTagName('p:spTree')[0]; if (t) html += pptxRenderTree(t, ctx, master.rels, identity, null, { skipPlaceholders: true, layoutDoc: null, masterDoc: master.doc }); }
              if (showMaster && raw.layoutDoc) { const t = raw.layoutDoc.getElementsByTagName('p:spTree')[0]; if (t) html += pptxRenderTree(t, ctx, raw.lrels, identity, null, { skipPlaceholders: true, layoutDoc: raw.layoutDoc, masterDoc: master.doc }); }
              const plain = [];
              const st = raw.sdoc && raw.sdoc.getElementsByTagName('p:spTree')[0];
              if (st) html += pptxRenderTree(st, ctx, raw.srels, identity, null, Object.assign({ plainParts: plain, hideFooters: true }, opts0));
              slide.html = html;
              const tp = plain.find(p => p.type === 'title' || p.type === 'ctrTitle');
              const lines = plain.filter(p => p !== tp).map(p => p.text).join('\n').split('\n').map(s => s.trim()).filter(Boolean);
              slide.title = (tp ? tp.text.split('\n').map(s => s.trim()).filter(Boolean).join(' ') : '') || lines.shift() || '(untitled slide)';
              slide.bullets = lines;
            } catch (e) { console.warn('Could not draw a slide, using its text instead', e); slide.html = ''; }
            if (!slide.title && raw.sdoc) {
              const texts = Array.prototype.map.call(raw.sdoc.getElementsByTagName('a:p'), pp => Array.prototype.map.call(pp.getElementsByTagName('a:t'), t => t.textContent).join('')).filter(t => t.trim());
              slide.title = texts[0] || '(untitled slide)'; slide.bullets = texts.slice(1);
            }
            slides.push(slide);
          }
          // Load the pictures that were asked for and swap their placeholders for real blob URLs
          const urlFor = {};
          for (const path of Object.keys(imgPending)) {
            try { const blob = await zip.file(path).async('blob'); const ext = path.split('.').pop().toLowerCase(); urlFor[path] = URL.createObjectURL(new Blob([blob], { type: MIME[ext] })); } catch (e) { urlFor[path] = ''; }
          }
          const swap = s => s.replace(/\u0001IMG:([^\u0001]+)\u0001/g, (m, p) => urlFor[p] || '');
          slides.forEach(s => { s.html = swap(s.html); if (/^url\(\u0001/.test(s.bg) || s.bg.indexOf('\u0001IMG:') !== -1) s.bg = swap(s.bg); });
          return { w: W, h: H, slides, blobUrls: Object.keys(urlFor).map(k => urlFor[k]).filter(Boolean) };
        }

        // One slide as an HTML stage sized to fit the space it is given, with text scaling to match
        function pptxSlideStageHtml(slide, W, H){
          const R = (W / H).toFixed(4);
          return `<div style="position:relative;width:100%;height:100%;container-type:size;display:flex;align-items:center;justify-content:center;">
            <div style="position:relative;width:min(100cqw, calc(100cqh * ${R}));aspect-ratio:${W} / ${H};container-type:inline-size;overflow:hidden;font-family:Calibri,Carlito,'Segoe UI',Arial,Helvetica,sans-serif;background:${slide.bg || '#fff'};border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.35);">${slide.html}</div>
          </div>`;
        }

        // ---- Presenting slides to the whole class (teacher sends, students follow) ----
        let lectureSlidesResyncTimer = null;
        let lectureSlidesRemote = null;      // { url, name, ext } of the deck the teacher announced
        let lectureSlidesPendingPage = null;
        let lectureSlidesLoadingUrl = null;
        let lectureSlidesFailCount = 0;

        // pdf.js and JSZip load in the background after start-up; wait for them before opening a deck
        async function lectureEnsureSlideLibs(){
          try { if (typeof window.__stitchLoadLibs === 'function') window.__stitchLoadLibs(); } catch (e) {}
          for (let i = 0; i < 80; i++) {   // up to ~20s
            if (window.pdfjsLib && window.JSZip) {
              try { if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch (e) {}
              return true;
            }
            await new Promise(r => setTimeout(r, 250));
          }
          return !!(window.pdfjsLib && window.JSZip);
        }

        function lectureBroadcastSlides(){
          if (!lectureIsTeacher() || !lectureSlides || !lectureSlides.remoteUrl) return;
          broadcastLectureSignal({ type: 'slides', url: lectureSlides.remoteUrl, name: lectureSlides.fileName, ext: lectureSlides.type, current: lectureSlides.current });
          broadcastLectureSignal({ type: 'view', view: 'slides' });
        }

        function lectureSlidesResyncSet(on){
          clearInterval(lectureSlidesResyncTimer); lectureSlidesResyncTimer = null;
          if (!on) return;
          // late joiners get the deck and the current slide within a few seconds
          lectureSlidesResyncTimer = setInterval(() => {
            if (!lectureIsTeacher() || liveLectureState.view !== 'slides' || !lectureSlides) { lectureSlidesResyncSet(false); return; }
            lectureBroadcastSlides();
          }, 5000);
        }

        async function lectureUploadAndAnnounceSlides(file, ext){
          const lectureId = liveLectureState.lectureId;
          const id = 'slides' + Date.now();
          lectureBroadcastNotice('Uploading slides for the class…');
          let url = await uploadLectureFileToStorage(file, lectureId, id);
          if (!url) url = await uploadLectureFileToStorage(file, lectureId, id + 'r');   // one more try
          if (!url) { pushInAppNotification('Slides not shared', 'Students could not receive the file. Check your connection, then choose it again.'); return; }
          if (liveLectureState.lectureId !== lectureId || !lectureSlides) return;
          lectureSlides.remoteUrl = url;
          lectureBroadcastSlides();
          lectureSlidesResyncSet(true);
          pushInAppNotification('Presenting', 'Students now see your slides and follow along.');
        }
        function lectureBroadcastNotice(t){ try { pushInAppNotification('Slides', t); } catch (e) {} }

        async function lectureReceiveSlides(payload){
          if (!payload || !payload.url) return;
          const sameDeck = lectureSlidesRemote && lectureSlidesRemote.url === payload.url;
          lectureSlidesRemote = { url: payload.url, name: payload.name, ext: payload.ext };
          if (sameDeck && lectureSlides) {
            if (typeof payload.current === 'number' && payload.current !== lectureSlides.current) {
              lectureSlides.current = payload.current;
              if (liveLectureState.view === 'slides') rerenderLectureScreen();
            }
            return;
          }
          if (lectureSlidesLoadingUrl === payload.url) return;
          lectureSlidesLoadingUrl = payload.url;
          try {
            if (!(await lectureEnsureSlideLibs())) throw new Error('viewer not ready');
            const res = await fetch(payload.url);
            if (!res.ok) throw new Error('download failed');
            const buf = await res.arrayBuffer();
            if (payload.ext === 'pdf') {
              const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
              lectureSlides = { type: 'pdf', pdfDoc: pdf, total: pdf.numPages, current: payload.current || 1, fileName: payload.name || 'Slides' };
            } else {
              const zip = await JSZip.loadAsync(buf);
              const deck = await pptxParseDeck(zip);
              const slides = deck.slides;
              if (!slides.length) throw new Error('No slides found');
              lectureSlides = { type: 'pptx', slides, w: deck.w, h: deck.h, current: Math.min(payload.current || 0, slides.length - 1), fileName: payload.name || 'Slides' };
            }
            if (lectureSlidesPendingPage != null) { lectureSlides.current = lectureSlidesPendingPage; lectureSlidesPendingPage = null; }
            lectureSlidesLoadingUrl = null;
            liveLectureState.view = 'slides';
            rerenderLectureScreen();
          } catch (err) {
            console.warn('Could not load presented slides', err);
            // Clear the flag so the next re-announce (every few seconds) tries again
            lectureSlidesLoadingUrl = null;
            lectureSlidesRemote = null;
            lectureSlidesFailCount = (lectureSlidesFailCount || 0) + 1;
            if (lectureSlidesFailCount === 1 || lectureSlidesFailCount % 6 === 0) pushInAppNotification('Loading the slides…', 'Having trouble getting them. Retrying.');
          }
        }

        function toggleLecturePresent(){
          if (!lectureIsTeacher()) return;
          closeLectureSheets();
          if (liveLectureState.view === 'slides') { setLectureView('grid'); broadcastLectureSignal({ type: 'view', view: 'grid' }); lectureSlidesResyncSet(false); return; }
          if (lectureSlides) { setLectureView('slides'); lectureBroadcastSlides(); lectureSlidesResyncSet(true); return; }
          const input = document.getElementById('lecture-slide-input');
          if (input) input.click();
        }

        function rerenderLectureScreen(){
          const screen = document.getElementById('lecture-call-screen');
          if (screen) screen.outerHTML = lectureCallHTML();
          attachLectureMedia();
          const classPadList = document.getElementById('desktop-classpad-resources-list');
          if (classPadList) classPadList.innerHTML = classPadResourcesHTML();
          const classPadUploaded = document.getElementById('desktop-classpad-uploaded-list');
          if (classPadUploaded) classPadUploaded.innerHTML = classPadUploadedResourcesHTML();
        }

        function updateLectureStageContent(){
          const view = liveLectureState.view;
          const stageHTML = view === 'whiteboard' ? lectureWhiteboardHTML() : (view === 'slides' ? lectureSlidesHTML() : lectureGridHTML());
          const el = document.getElementById('lecture-stage-content');
          if (el) el.innerHTML = stageHTML;
          attachLectureMedia();
        }

        function attachLectureMedia(){
          try { reconcileLectureAudio(); } catch (e) {}
          if (liveLectureState.view === 'grid') {
            const v = document.getElementById('lecture-local-video');
            if (v) v.srcObject = (liveLectureState.screenSharing && lectureScreenStream) ? lectureScreenStream : lectureLocalStream;
            Object.keys(lecturePresence).forEach(attachLectureRemoteVideo);
          } else if (liveLectureState.view === 'whiteboard') {
            initWhiteboardCanvas();
          } else if (liveLectureState.view === 'slides' && lectureSlides && lectureSlides.type === 'pdf') {
            renderPdfSlidePage();
          }
          if (lecturePreview && lecturePreview.kind === 'pdf' && lecturePreview.status === 'ready') renderPreviewPdfPage();
        }

        let lectureMinimized = false;

        // Swap screens with a short crossfade instead of a hard cut, so minimising, resuming or
        // leaving a class call doesn't flash (the video tiles are rebuilt on every swap).
        function lectureSmoothSwap(fn){
          const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (!reduce && typeof document.startViewTransition === 'function') {
            try { document.startViewTransition(() => { fn(); }); return; } catch (e) {}
          }
          fn();
        }

        // Tapping "Back" during a live lecture used to call endLecture() outright
        function minimizeLecture(fromPopState){
          if (!liveLectureState.connected) { closeOverlay(fromPopState); return; }
          // Back while the whiteboard is open only closes the whiteboard (back to the call view); it never
          // leaves or minimizes the call
          if (liveLectureState.view === 'whiteboard') {
            if (lectureIsTeacher()) toggleLectureWhiteboard(); else setLectureView('grid');
            if (fromPopState) { overlayHistoryPushed = false; try { openOverlay('lectureCall'); attachLectureMedia(); } catch (e) {} }
            return;
          }
          lectureMinimized = true;
          syncLectureBgAudio();
          lectureSmoothSwap(() => {
            if (guestLectureMode) { if (fromPopState) overlayHistoryPushed = false; closeOverlay(); showLectureBanner(); return; }
            // The browser already popped this overlay's history entry when the phone's back button was
            // used
            if (fromPopState) overlayHistoryPushed = false;
            const lc = lectureClassById(liveLectureState.classId);
            if (lc) { currentCourseId = lc.virtualCourseId; openOverlay('courseDetail'); } else closeOverlay();
            showLectureBanner();
          });
        }

        function resumeLecture(){
          if (!liveLectureState.connected) return;
          lectureMinimized = false;
          lectureSmoothSwap(() => {
            hideLectureBanner();
            removeLectureBgAudio();
            openOverlay('lectureCall');
            attachLectureMedia();
          });
        }

        // ---- Minimized class call: the same floating, draggable card the 1:1/group call uses
        function updateLectureInlinePanel(){
          const t = document.getElementById('lecture-inline-timer');
          if (t) t.textContent = formatCallTime(liveLectureState.seconds);
          const m = document.getElementById('lecture-inline-mute-btn');
          if (m) m.innerHTML = Icon(liveLectureState.muted ? 'micOff' : 'mic', 'w-4 h-4');
        }
        // Hide the floating card whenever the inline panel is on screen (same call, one panel).
        function syncLectureBannerVisibility(){
          const banner = document.getElementById('call-minimized-banner');
          if (!banner || !lectureBannerActive()) return;
          if (typeof callMinimized !== 'undefined' && callMinimized) return;
          if (typeof callBannerDrag !== 'undefined' && callBannerDrag) return; // don't fight an in-progress drag
          const inline = !!document.getElementById('lecture-inline-panel');
          banner.classList.toggle('hidden', inline);
          if (!inline) { updateMinimizedCallBanner(); applyCallBannerPos(); }
        }
        // Watches the screen/overlay so the floating card and the inline panel swap places as the
        // person navigates (in a class -> inline panel
        let lectureBannerObs = null;
        let lectureBannerObsNodes = [];
        let lectureBannerSyncTimer = null;
        function scheduleLectureBannerSync(delay){
          if (!lectureMinimized) return;
          clearTimeout(lectureBannerSyncTimer);
          lectureBannerSyncTimer = setTimeout(syncLectureBannerVisibility, typeof delay === 'number' ? delay : 30);
        }
        function ensureLectureBannerObserver(){
          const nodes = ['overlay','screen'].map(id => document.getElementById(id)).filter(Boolean);
          if (!nodes.length) return;
          if (lectureBannerObs && nodes.length === lectureBannerObsNodes.length && nodes.every((n, i) => n === lectureBannerObsNodes[i])) return;
          if (lectureBannerObs) lectureBannerObs.disconnect();
          lectureBannerObs = new MutationObserver(() => scheduleLectureBannerSync());
          nodes.forEach(n => lectureBannerObs.observe(n, { childList: true, subtree: true }));
          lectureBannerObsNodes = nodes;
        }

        function lectureBannerActive(){
          return !!(liveLectureState.connected && lectureMinimized);
        }
        function showLectureBanner(){
          const banner = document.getElementById('call-minimized-banner');
          if (!banner) return;
          const inlineShown = !!document.getElementById('lecture-inline-panel');
          banner.classList.toggle('hidden', inlineShown);
          if (!inlineShown) {
            if (typeof updateMinimizedCallBanner === 'function') updateMinimizedCallBanner();
            if (typeof applyCallBannerPos === 'function') applyCallBannerPos();
          }
          ensureLectureBannerObserver();
          scheduleLectureBannerSync(60);
        }
        function hideLectureBanner(){
          const banner = document.getElementById('call-minimized-banner');
          if (banner && !(typeof callMinimized !== 'undefined' && callMinimized)) banner.classList.add('hidden');
        }
        // While minimized the lecture screen (and its <video> elements) is gone, so the remote
        // audio is played through hidden <audio> elements instead
        // The remote audio plays through the grid's <video> tiles. When those tiles aren't on screen
        // (call minimized, or the whiteboard / slides are showing) hidden <audio> elements carry it so
        // the moderator is still heard.
        function lectureNeedsBgAudio(){
          return lectureMinimized || (liveLectureState.connected && liveLectureState.view && liveLectureState.view !== 'grid');
        }
        function reconcileLectureAudio(){
          if (lectureNeedsBgAudio()) syncLectureBgAudio(); else removeLectureBgAudio();
        }
        function syncLectureBgAudio(){
          if (!lectureNeedsBgAudio()) return;
          let box = document.getElementById('lecture-bg-audio-box');
          if (!box) { box = document.createElement('div'); box.id = 'lecture-bg-audio-box'; box.style.display = 'none'; document.body.appendChild(box); }
          Object.keys(lectureRemoteStreams).forEach(pid => {
            const stream = lectureRemoteStreams[pid];
            if (!stream) return;
            let a = box.querySelector('audio[data-peer="' + pid + '"]');
            if (!a) { a = document.createElement('audio'); a.setAttribute('data-peer', pid); a.autoplay = true; a.setAttribute('playsinline', ''); box.appendChild(a); }
            if (a.srcObject !== stream) { a.srcObject = stream; try { a.play(); } catch (e) {} }
          });
        }
        function removeLectureBgAudio(){
          const box = document.getElementById('lecture-bg-audio-box');
          if (box) box.remove();
        }
        function lectureBannerToggleMute(){
          toggleLectureControl('muted');
          updateLectureInlinePanel();
          if (typeof updateMinimizedCallBanner === 'function') updateMinimizedCallBanner();
        }

        // Notes taken from the minimized card land in the classroom Notebook (notebookNotes), one
        // note per lecture, so they show up with the rest of the class notes afterwards
        function lectureNoteId(){ return 'lecnote-' + liveLectureState.lectureId; }
        function lectureNoteText(){
          const n = notebookNotes.find(x => x.id === lectureNoteId());
          return n ? n.text : '';
        }
        function saveLectureNoteText(text){
          const id = lectureNoteId();
          const idx = notebookNotes.findIndex(x => x.id === id);
          const trimmed = String(text || '');
          if (!trimmed.trim()) {
            if (idx !== -1) notebookNotes.splice(idx, 1);
          } else if (idx !== -1) {
            notebookNotes[idx].text = trimmed;
          } else {
            const cls = lectureClassById(liveLectureState.classId);
            notebookNotes.unshift({ id, text: trimmed, time: (cls ? cls.name + ', ' : '') + 'Just now' });
          }
          if (typeof refreshClassPadSurfaces === 'function') refreshClassPadSurfaces();
        }

        // Add someone to the running class call: only people who have already JOINED the class
        // (its members list, plus the teacher) can be added
        let lectureAddRinged = new Set();
        function lectureAddCandidateIds(){
          const cls = lectureClassById(liveLectureState.classId);
          if (!cls) return [];
          const ids = new Set((cls.members || []).filter(Boolean));
          if (cls.teacherId) ids.add(cls.teacherId);
          const myId = _cachedAuthUser && _cachedAuthUser.id;
          if (myId) ids.delete(myId);
          return Array.from(ids);
        }
        async function openLectureAddPeople(){
          const modal = document.getElementById('lectureAddModal');
          const list = document.getElementById('lectureAddList');
          if (!modal || !list) return;
          modal.classList.remove('hidden');
          list.innerHTML = '<div class="text-sm text-gray-400 text-center py-6">Loading students...</div>';
          const ids = lectureAddCandidateIds();
          if (!ids.length) { list.innerHTML = '<div class="text-sm text-gray-400 text-center py-6">No one else has joined this course yet.</div>'; return; }
          let profiles = {};
          const sb = getSupabaseClient();
          try {
            if (sb) {
              const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,name,username,photo').in('user_id', ids);
              (data || []).forEach(p => { profiles[p.user_id] = p; });
            }
          } catch (e) {}
          list.innerHTML = ids.map(uid => {
            const pr = profiles[uid] || {};
            const name = pr.name || pr.username || 'Member';
            const done = lectureAddRinged.has(uid);
            return `<div class="flex items-center gap-3 py-2">
              <div class="ph-av w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0">${avatarMediaHTML(pr.photo || null, 'user', 'w-5 h-5', name)}</div>
              <div class="flex-1 min-w-0 text-sm font-semibold text-gray-800 truncate">${escapeHtml(name)}</div>
              <button id="lecture-add-btn-${uid}" onclick="ringLectureMember('${uid}')" ${done ? 'disabled' : ''} class="text-xs font-bold px-3 py-1.5 rounded-full text-white flex-shrink-0" style="background:${done ? '#9ca3af' : ROYAL};">${done ? 'Invited' : 'Add'}</button>
            </div>`;
          }).join('');
        }
        function closeLectureAddPeople(){
          const modal = document.getElementById('lectureAddModal');
          if (modal) modal.classList.add('hidden');
        }
        function ringLectureMember(uid){
          const cls = lectureClassById(liveLectureState.classId);
          if (!cls || !uid) return;
          if (!lectureAddCandidateIds().includes(uid)) return;
          const l = (cls.lectures || []).find(x => x.id === liveLectureState.lectureId) || { id: liveLectureState.lectureId, title: 'Live session' };
          const callerName = (profileData && profileData.name) || 'Someone';
          broadcastLectureRingToUser(uid, { classId: cls.id, className: cls.name, lecture: { id: l.id, title: l.title, date: l.date, time: l.time }, callerName, callerPhoto: (profileData && profileData.photo) || null });
          try { sendPushTo(uid, { title: `${callerName} added you to a live session in ${cls.name}`, body: l.title || 'Live session', tag: 'lecture-' + l.id, data: { kind: 'lecture', classId: cls.id, lectureId: l.id } }); } catch (e) {}
          lectureAddRinged.add(uid);
          const btn = document.getElementById('lecture-add-btn-' + uid);
          if (btn) { btn.textContent = 'Invited'; btn.disabled = true; btn.style.background = '#9ca3af'; }
        }

        function endLecture(remoteEnded){
          const recStopPromise = lectureRec.on ? stopLectureRecording() : null;
          lectureSlidesResyncSet(false); lectureSlidesRemote = null; lectureSlidesPendingPage = null; lectureSlidesLoadingUrl = null;
          const recLectureId = liveLectureState.lectureId;
          lectureMinimized = false;
          hideLectureBanner();
          removeLectureBgAudio();
          lectureAddRinged = new Set();
          if (typeof closeCallNotesModal === 'function') closeCallNotesModal();
          if (typeof closeLectureAddPeople === 'function') closeLectureAddPeople();
          if (typeof resetCallBannerPos === 'function') resetCallBannerPos();
          clearLectureTimer();
          stopLectureLocalStream();
          stopLectureScreenStream();
          const cls = lectureClassById(liveLectureState.classId);
          const isTeacher = cls && cls.role === 'teacher';
          if (isTeacher && !remoteEnded) broadcastLectureSignal({ type: 'end' });
          teardownLectureSignaling();
          inLectureCall = false;
          // Only drop the lecture from the class's live-lecture list when the teacher actually ended
          // it for everyone (isTeacher ending it here, or this client receiving that teacher's 'end'
          if (cls && (isTeacher || remoteEnded)) {
            if (isTeacher) {
              const endedLec = (cls.lectures || []).find(l => l.id === liveLectureState.lectureId);
              cls.callLog = (cls.callLog || []).concat([{ id: liveLectureState.lectureId, title: (endedLec && endedLec.title) || 'Live session', endedAt: Date.now(), seconds: liveLectureState.seconds || 0 }]).slice(-200);
            }
            cls.lectures = (cls.lectures || []).filter(l => l.id !== liveLectureState.lectureId);
            if (isTeacher) queueSaveClassRemote(cls);
            if (isTeacher && recStopPromise) saveLectureRecording(cls, recLectureId, recStopPromise);
          }
          guestLectureMode = false;
          if (typeof meetingChatTeardown === 'function') meetingChatTeardown();
          liveLectureState = { classId: null, lectureId: null, connected: false, seconds: 0, muted: false, camOff: false, handRaised: false, view: 'grid', screenSharing: false };
          lectureSlides = null;
          if (whiteboardAttachment && whiteboardAttachment.url) URL.revokeObjectURL(whiteboardAttachment.url);
          lectureAttachments.forEach(a => { if (a.url) URL.revokeObjectURL(a.url); });
          whiteboardStrokes = [];
          wbView = { x: 0, y: 0, k: 1 }; wbSel = null; wbActions = [];
          whiteboardAttachment = null;
          lecturePreview = null;
          lectureMoreSheetOpen = false;
          lectureReactionsSheetOpen = false;
          lectureCommentSheetOpen = false;
          cuUnmountCommentBar();
          lectureResourcesPanelOpen = false;
          lectureFloatingReactions = [];
          lectureFloatingComments = [];
          lectureAttachments = [];
          pendingAutoOpenAttachmentId = null;
          lectureSmoothSwap(() => {
            if (cls && cls.virtualCourseId) { currentCourseId = cls.virtualCourseId; openOverlay('courseDetail'); return; }
            closeOverlay();
          });
        }

        const LECTURE_TILE_COLORS = ['bg-orange-500','bg-purple-500','bg-teal-500','bg-blue-500','bg-rose-500','bg-emerald-500','bg-indigo-500','bg-amber-500','bg-cyan-500','bg-pink-500'];

        // ---- Lecture video tile rendering (local/remote participants) ----
        function lectureLocalMediaHTML(){
          const isSharing = liveLectureState.screenSharing && lectureScreenStream;
          const showLocalVideo = isSharing || (lectureLocalStream && !liveLectureState.camOff && !liveLectureState.mediaError);
          // Screen share stays un-cropped (object-contain) so the whole shared screen is visible
          // instead of being cover-cropped like a face
          if (showLocalVideo) return `<video id="lecture-local-video" autoplay playsinline muted class="w-full h-full ${isSharing ? 'object-contain bg-black' : 'object-cover'}" style="${isSharing ? '' : (liveLectureState.facing === 'environment' ? '' : 'transform:scaleX(-1);')}"></video>`;
          return `<div class="w-full h-full flex items-center justify-center"><div class="cu-avatar ph-av">${avatarMediaHTML(profileData.photo, 'user', 'w-8 h-8 text-gray-500', avMe())}</div></div>`;
        }

        function lectureLocalBadgesHTML(){
          const st = liveLectureState;
          return `
            ${st.screenSharing ? `<span class="cu-chip" style="top:8px;left:8px;bottom:auto;display:inline-flex;align-items:center;gap:5px;background:rgba(30,144,255,.88);">${Icon('monitor','w-3 h-3')} Presenting</span>` : ''}
            ${(!st.camOff && !st.screenSharing && lectureLocalStream && lectureLocalStream.getVideoTracks().length) ? `<span class="cu-flip" title="Flip camera" onclick="event.stopPropagation();flipLectureCamera()"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg></span>` : ''}
            ${st.muted ? `<span class="cu-corner cu-mute">${Icon('micOff','w-3.5 h-3.5')}</span>` : ''}
            ${st.camOff && !st.screenSharing ? `<span class="cu-corner" style="right:${st.muted ? '40px' : '8px'};">${Icon('cameraOff','w-3.5 h-3.5')}</span>` : ''}
            ${st.handRaised ? `<span class="cu-corner cu-hand" style="top:${st.screenSharing ? '40px' : '8px'};">${cuEmoji('handRaised')}</span>` : ''}`;
        }

        function lectureTileWrapperHTML(videoInner, badgesInner, caption, tileId, bgClass, spotlight, speakKey){
          return `
            <div class="cu-tile" ${speakKey ? `data-speak="${speakKey}"` : ''} ${tileId ? `id="${tileId}"` : ''} style="width:100%;height:100%;${spotlight ? 'border-radius:22px;' : ''}">
              ${videoInner}
              ${badgesInner || ''}
              <span class="cu-chip">${caption}</span>
            </div>`;
        }

        function lectureRemoteBadgesHTML(p){
          return `
            ${p.sharingScreen ? `<span class="cu-chip" style="top:8px;left:8px;bottom:auto;display:inline-flex;align-items:center;gap:5px;background:rgba(30,144,255,.88);">${Icon('monitor','w-3 h-3')} Presenting</span>` : ''}
            ${p.muted ? `<span class="cu-corner cu-mute">${Icon('micOff','w-3.5 h-3.5')}</span>` : ''}
            ${p.handRaised ? `<span class="cu-corner cu-hand" style="top:${p.sharingScreen ? '40px' : '8px'};color:#f59e0b;">${typeof cuIconSvg === 'function' ? cuIconSvg('handRaised','w-4 h-4') : Icon('handRaised','w-4 h-4')}</span>` : ''}`;
        }

        function updateLectureRemoteBadges(){
          Object.keys(lecturePresence).forEach(peerId => {
            const el = document.getElementById('lecture-remote-badges-' + peerId);
            if (el) el.innerHTML = lectureRemoteBadgesHTML(lecturePresence[peerId]);
          });
        }

        // Teacher-only: silence the whole room in one tap (students can unmute themselves again)
        let lectureEveryoneMuted = false;
        function muteEveryoneInLecture(){
          if (!lectureIsTeacher()) return;
          if (!Object.keys(lecturePresence).length) { pushInAppNotification('Session', 'No one else has joined this session yet.'); return; }
          lectureEveryoneMuted = Object.keys(lecturePresence).some(k => !lecturePresence[k].muted);
          broadcastLectureSignal({ type: lectureEveryoneMuted ? 'mute-all' : 'unmute-all' });
          Object.keys(lecturePresence).forEach(k => { lecturePresence[k].muted = lectureEveryoneMuted; });
          updateLectureRemoteBadges();
          callToast(lectureEveryoneMuted ? 'Muted everyone' : 'Unmuted everyone');
          try { updateLectureSheetsRegion(); const bar = document.querySelector('.cu-adminbar'); if (bar) bar.outerHTML = lectureAdminBarHTML(); } catch (e) {}
        }

        function lectureAdminBarHTML(){
          if (!lectureIsTeacher() || !Object.keys(lecturePresence).length) return '';
          return `<div class="cu-adminbar" style="padding-top:2px;"><button onclick="muteEveryoneInLecture()" class="cu-pill">${Icon('muteAll','w-4 h-4')}<span>${lectureEveryoneMuted ? 'Unmute everyone' : 'Mute everyone'}</span></button></div>`;
        }

        function lectureGridHTML(){
          const iAmTeacher = lectureIsTeacher();
          const peerIds = Object.keys(lecturePresence);
          // Whoever is presenting (me or a peer) takes over the stage below instead of sitting in an
          // equal-sized grid cell like everyone else
          const localSharing = liveLectureState.screenSharing && lectureScreenStream;
          const remoteSharingId = peerIds.find(id => lecturePresence[id].sharingScreen);
          const spotlightId = localSharing ? 'local' : (remoteSharingId || null);

          const localTile = lectureTileWrapperHTML(
            `<div id="lecture-local-media" class="w-full h-full">${lectureLocalMediaHTML()}</div>`,
            `<div id="lecture-local-badges">${lectureLocalBadgesHTML()}</div>`,
            iAmTeacher ? 'You (Host)' : 'You',
            'lecture-local-tile',
            localSharing ? 'bg-black' : null,
            spotlightId === 'local',
            'local'
          );
          const sortedPeerIds = peerIds.slice().sort((a, b) => {
            const ta = lecturePresence[a].isTeacher ? 1 : 0;
            const tb = lecturePresence[b].isTeacher ? 1 : 0;
            return tb - ta;
          });
          const otherTileHTML = {};
          sortedPeerIds.forEach((peerId, i) => {
            const p = lecturePresence[peerId];
            const stream = lectureRemoteStreams[peerId];
            const showVideo = (!p.camOff || p.sharingScreen) && stream && stream.getVideoTracks().some(t => t.enabled);
            const isSpotlight = spotlightId === peerId;
            const videoInner = `
              <video id="lecture-remote-video-${peerId}" autoplay playsinline class="w-full h-full ${isSpotlight ? 'object-contain' : 'object-cover'} ${showVideo ? '' : 'hidden'}"></video>
              ${!showVideo ? `<div class="w-full h-full flex items-center justify-center"><div class="cu-avatar ${LECTURE_TILE_COLORS[i % LECTURE_TILE_COLORS.length]}">${avInitialsHTML(p.name) || `<span class="text-white font-bold text-2xl">${escapeHtml((p.name || '?').trim().charAt(0).toUpperCase())}</span>`}</div></div>` : ''}`;
            const badgesInner = `<div id="lecture-remote-badges-${peerId}">${lectureRemoteBadgesHTML(p)}</div>`;
            const caption = `${escapeHtml(p.name)}${p.isTeacher ? ' (Host)' : ''}`;
            otherTileHTML[peerId] = lectureTileWrapperHTML(videoInner, badgesInner, caption, null, null, isSpotlight, peerId);
          });

          const mediaErr = liveLectureState.mediaError ? (/denied/i.test(liveLectureState.mediaError) ? `<button type="button" class="cu-grant" onclick="grantCameraMicAccess('lecture')">Tap to grant camera/mic access</button>` : `<div class="cu-grant cu-grant-text">${escapeHtml(liveLectureState.mediaError)}</div>`) : '';

          // Phones: full screen layouts
          if (window.innerWidth < 1100) {
            const flipBtn = (!liveLectureState.camOff && !localSharing) ? `<span class="cu-flip lc-flip" title="Flip camera" onclick="event.stopPropagation();typeof flipLectureCamera==='function'?flipLectureCamera():(typeof flipCallCamera==='function'&&flipCallCamera())">${typeof CALL_FLIP_ICON !== 'undefined' ? CALL_FLIP_ICON : ''}</span>` : '';
            const localT = localTile.replace('<span class="cu-chip">', flipBtn + '<span class="cu-chip">');
            const cell = (t) => `<div class="lc-fcell">${t}</div>`;
            const SHOW = 10;
            if (spotlightId) {
              const others = spotlightId === 'local' ? sortedPeerIds : ['local', ...sortedPeerIds.filter(id => id !== spotlightId)];
              const row = others.slice(0, 3).map(id => cell(id === 'local' ? localT : otherTileHTML[id])).join('');
              const presenter = spotlightId === 'local'
                ? `<div class="ct-mecard lc-mecard"><span class="ct-mecard-i"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M12 7v6M9.5 9.5L12 7l2.5 2.5"/></svg></span><b>You are presenting your screen</b><span>Everyone in the session can see it</span><button class="ct-stop-share" onclick="toggleLectureScreenShare()">Stop presenting</button><div class="hidden">${localTile}</div></div>`
                : `<span class="ct-who">${escapeHtml(String((lecturePresence[spotlightId] || {}).name || 'Someone').split(' ')[0])} is presenting</span>${otherTileHTML[spotlightId]}`;
              // people past the first three keep playing their sound, out of sight
              const offRow = others.slice(3).filter(id => id !== 'local').map(id => otherTileHTML[id]).join('');
              return `${mediaErr}${lectureAdminBarHTML()}<div class="lc-share"><div class="lc-share-main">${presenter}</div>${row ? `<div class="lc-share-row">${row}</div>` : ''}<div class="lc-off">${offRow}</div></div>`;
            }
            const all = (iAmTeacher ? ['local'] : []).concat(sortedPeerIds).concat(iAmTeacher ? [] : ['local']);
            if (all.length <= 5) {
              return `${mediaErr}${lectureAdminBarHTML()}<div class="lc-fill">${cuGridHTML(all.map(id => id === 'local' ? localT : otherTileHTML[id]))}</div>`;
            }
            // many people: the teacher (or first person) on top, everyone else in a grid of three that scrolls, you first
            const topId = all[0] === 'local' ? 'local' : all[0];
            const rest = all.filter(id => id !== topId);
            const ordered = rest.indexOf('local') > -1 ? ['local'].concat(rest.filter(id => id !== 'local')) : rest;
            const more = ordered.length - SHOW;
            return `${mediaErr}${lectureAdminBarHTML()}<div class="lc-many">
                <div class="lc-many-top">${topId === 'local' ? localT : otherTileHTML[topId]}</div>
                <div class="lc-many-grid">${ordered.slice(0, SHOW).map(id => cell(id === 'local' ? localT : otherTileHTML[id])).join('')}${more > 0 ? `<button type="button" class="lc-fcell lc-fmore" onclick="openLecturePeopleSheet()"><b>+${more}</b><span>more ${more === 1 ? 'person' : 'people'}</span></button>` : ''}</div>
                <div class="lc-off">${ordered.slice(SHOW).filter(id => id !== 'local').map(id => otherTileHTML[id]).join('')}</div>
              </div>`;
          }

          if (spotlightId) {
            const spotlightTile = spotlightId === 'local' ? localTile : otherTileHTML[spotlightId];
            const stripIds = spotlightId === 'local' ? sortedPeerIds : ['local', ...sortedPeerIds.filter(id => id !== spotlightId)];
            const stripTiles = stripIds.map(id => `<div style="width:124px;height:100%;flex-shrink:0;">${id === 'local' ? localTile : otherTileHTML[id]}</div>`).join('');
            return `
              ${mediaErr}
              ${lectureAdminBarHTML()}
              <div class="flex-1 min-h-0 flex flex-col gap-2" style="padding:8px 12px;">
                <div class="flex-1 min-h-0">${spotlightTile}</div>
                ${stripTiles ? `<div class="flex gap-2 overflow-x-auto flex-shrink-0" style="height:92px;">${stripTiles}</div>` : ''}
              </div>`;
          }

          const orderedTiles = iAmTeacher
            ? [localTile].concat(sortedPeerIds.map(id => otherTileHTML[id]))
            : sortedPeerIds.map(id => otherTileHTML[id]).concat([localTile]);
          return `
            ${mediaErr}
            ${lectureAdminBarHTML()}
            <div class="flex-1 min-h-0" style="padding:8px 12px;">${cuGridHTML(orderedTiles)}</div>`;
        }

        let lectureChannel = null;
        let myLecturePeerId = null;
        let lecturePresence = {}; 
        let lecturePeerConnections = {}; 
        let lectureRemoteStreams = {}; 
        let lecturePendingIce = {}; 
        let lectureRemoteDescSet = {}; 
        let lectureNegState = {};

        function lectureIsTeacher(){
          const cls = lectureClassById(liveLectureState.classId);
          return !!(cls && cls.role === 'teacher');
        }

        async function joinLectureSignaling(lectureId){
          const sb = getSupabaseClient();
          if (!sb) return;
          // The room is private: the server lets in the teacher and enrolled students. A session that has just been started may
          // take a moment to be saved, so ask again for a little while.
          const classId = liveLectureState.classId, still = () => liveLectureState.connected && liveLectureState.lectureId === lectureId;
          for (let i = 0; ; i++) {
            let error = null;
            try { error = (await sb.rpc('join_lecture_chat', { p_class: classId, p_lecture: String(lectureId) })).error; } catch (e) { error = e; }
            if (!still()) return;
            if (!error) break;
            if (i >= 9) { console.warn('Could not enter the session:', error); pushInAppNotification("Couldn't join the session", 'Check that you are enrolled in this course, then try again.'); return; }
            await new Promise(r => setTimeout(r, 1200));
            if (!still()) return;
          }
          myLecturePeerId = newCallPeerId();
          lecturePresence = {};
          lecturePeerConnections = {};
          lectureRemoteStreams = {};
          lecturePendingIce = {};
          lectureRemoteDescSet = {};
          lectureChannel = sb.channel(`lecture:${lectureId}`, { config: { private: true, broadcast: { self: false }, presence: { key: myLecturePeerId } } });
          lectureChannel.on('broadcast', { event: 'lecture-signal' }, ({ payload }) => handleLectureSignal(payload));
          lectureChannel.on('presence', { event: 'sync' }, () => syncLecturePresence());
          lectureChannel.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              lectureChannel.track({ name: (profileData && profileData.name) || 'Member', photo: (profileData && profileData.photo) || null, muted: liveLectureState.muted, camOff: liveLectureState.camOff, handRaised: false, isTeacher: lectureIsTeacher(), uid: lectureMyUid() });
            }
          });
        }

        function lectureMyUid(){ try { return (_cachedAuthUser && _cachedAuthUser.id) || null; } catch (e) { return null; } }

        function syncLecturePresence(){
          if (!lectureChannel) return;
          const state = lectureChannel.presenceState();
          const seen = new Set();
          const newlyJoined = [];
          Object.keys(state).forEach(key => {
            if (key === myLecturePeerId) return;
            const meta = (state[key] && state[key][0]) || {};
            // my own account open on another device/tab: not a second participant
            if (meta.uid && meta.uid === lectureMyUid()) return;
            seen.add(key);
            if (!lecturePresence[key]) newlyJoined.push(key);
            lecturePresence[key] = { name: meta.name || 'Member', photo: meta.photo || null, muted: !!meta.muted, camOff: !!meta.camOff, handRaised: !!meta.handRaised, isTeacher: !!meta.isTeacher };
            ensureLecturePeerConnection(key);
          });
          let anyoneLeft = false;
          Object.keys(lecturePresence).forEach(key => { if (!seen.has(key)) { anyoneLeft = true; leaveLecturePeer(key); } });
          if (newlyJoined.length || anyoneLeft) {
            updateLectureStageContent();
          } else {
            updateLectureRemoteBadges();
          }
          if (newlyJoined.length && lectureIsTeacher()) {
            if (liveLectureState.view === 'slides') lectureBroadcastSlides();
            else broadcastLectureSignal({ type: 'view', view: liveLectureState.view, strokes: wbCompactStrokes() });
            if (liveLectureState.screenSharing) broadcastLectureSignal({ type: 'screen-share', active: true });
          }
        }

        function leaveLecturePeer(key){
          delete lecturePresence[key];
          delete lectureRemoteStreams[key];
          const pc = lecturePeerConnections[key];
          if (pc) { pc.onicecandidate = null; pc.ontrack = null; pc.onnegotiationneeded = null; pc.close(); }
          delete lecturePeerConnections[key];
          delete lecturePendingIce[key];
          delete lectureRemoteDescSet[key];
          delete lectureNegState[key];
        }

        function ensureLecturePeerConnection(peerId){
          if (lecturePeerConnections[peerId]) return lecturePeerConnections[peerId];
          const pc = new RTCPeerConnection(RTC_ICE_SERVERS);
          lecturePeerConnections[peerId] = pc;
          lecturePendingIce[peerId] = [];
          lectureRemoteDescSet[peerId] = false;
          let addedVideo = false;
          if (lectureLocalStream) {
            lectureLocalStream.getTracks().forEach(t => {
              if (t.kind === 'video' && liveLectureState.screenSharing && lectureScreenStream) {
                pc.addTrack(lectureScreenStream.getVideoTracks()[0], lectureScreenStream); addedVideo = true;
              } else {
                pc.addTrack(t, lectureLocalStream); if (t.kind === 'video') addedVideo = true;
              }
            });
          }
          if (!addedVideo && liveLectureState.screenSharing && lectureScreenStream) {
            const st = lectureScreenStream.getVideoTracks()[0];
            if (st) pc.addTrack(st, lectureScreenStream);
          }
          pc.onicecandidate = (e) => {
            if (e.candidate) broadcastLectureSignal({ type: 'rtc-ice', to: peerId, candidate: e.candidate });
          };
          pc.ontrack = (e) => {
            lectureRemoteStreams[peerId] = e.streams[0];
            if (typeof syncLectureBgAudio === 'function') syncLectureBgAudio();
            attachLectureRemoteVideo(peerId);
            rerenderLectureScreen();
          };
          // Either side may start a new round (adding the screen when there is no camera, a camera
          // switched on later). If both start at once, the "polite" side (smaller id) steps back.
          pc.onnegotiationneeded = async () => {
            const ns = lectureNegState[peerId] || (lectureNegState[peerId] = { making: false, ignore: false });
            try {
              ns.making = true;
              const offer = await pc.createOffer();
              if (pc.signalingState !== 'stable') return;
              await pc.setLocalDescription(offer);
              broadcastLectureSignal({ type: 'rtc-offer', to: peerId, sdp: pc.localDescription });
            } catch (e) {  }
            finally { ns.making = false; }
          };
          return pc;
        }

        function attachLocalTracksToLecturePeers(){
          if (!lectureLocalStream) return;
          Object.values(lecturePeerConnections).forEach(pc => {
            const already = pc.getSenders().map(s => s.track);
            lectureLocalStream.getTracks().forEach(t => { if (!already.includes(t)) pc.addTrack(t, lectureLocalStream); });
          });
        }

        async function flushLecturePendingIce(peerId, pc){
          const queued = lecturePendingIce[peerId] || [];
          for (const c of queued) { try { await pc.addIceCandidate(c); } catch (e) {  } }
          lecturePendingIce[peerId] = [];
        }

        function attachLectureRemoteVideo(peerId){
          const v = document.getElementById('lecture-remote-video-' + peerId);
          const stream = lectureRemoteStreams[peerId];
          if (v && stream) v.srcObject = stream;
        }

        function teardownLectureSignaling(){
          Object.keys(lecturePeerConnections).forEach(leaveLecturePeer);
          lecturePeerConnections = {};
          lectureRemoteStreams = {};
          lecturePresence = {};
          lecturePendingIce = {};
          lectureRemoteDescSet = {};
          lectureNegState = {};
          lectureWbResyncSet(false);
          myLecturePeerId = null;
          if (lectureChannel) {
            const sb = getSupabaseClient();
            if (sb) sb.removeChannel(lectureChannel);
            lectureChannel = null;
          }
        }

        function broadcastLectureSignal(payload, isRetry){
          if (!lectureChannel) return;
          let res;
          try { res = lectureChannel.send({ type: 'broadcast', event: 'lecture-signal', payload: Object.assign({ lectureId: liveLectureState.lectureId, from: myLecturePeerId }, payload) }); } catch (e) { res = null; }
          // Whiteboard, view and screen-share messages matter: if one did not go through, send it once more
          const important = payload && (payload.type === 'view' || payload.type === 'slides' || payload.type === 'slide-page' || payload.type === 'screen-share' || payload.type === 'wb-strokes');
          if (important && !isRetry && res && typeof res.then === 'function') {
            res.then(r => { if (r && r !== 'ok') setTimeout(() => broadcastLectureSignal(payload, true), 700); }).catch(() => setTimeout(() => broadcastLectureSignal(payload, true), 700));
          }
        }

        // Whiteboard strokes are sent rounded and thinned, in one message shortly after the last change,
        // so a long drawing never gets too big to send
        let wbSyncTimer = null;
        function wbCompactStrokes(){
          return (whiteboardStrokes || []).map(st => {
            if (!st || !Array.isArray(st.points)) return st;
            const out = [];
            let last = null;
            st.points.forEach((pt, i) => {
              const x = Math.round(pt.x * 10) / 10, y = Math.round(pt.y * 10) / 10;
              if (last && i !== st.points.length - 1 && Math.abs(x - last.x) < 1.2 && Math.abs(y - last.y) < 1.2) return;
              last = { x, y }; out.push(last);
            });
            return Object.assign({}, st, { points: out });
          });
        }
        function wbSyncStrokes(){
          clearTimeout(wbSyncTimer);
          wbSyncTimer = setTimeout(() => { broadcastLectureSignal({ type: 'wb-strokes', strokes: wbCompactStrokes() }); }, 40);
        }
        // While the whiteboard is open the moderator re-sends it every few seconds, so a student whose
        // connection blinked still catches up
        let lectureWbResyncTimer = null;
        function lectureWbResyncSet(on){
          clearInterval(lectureWbResyncTimer); lectureWbResyncTimer = null;
          if (!on) return;
          lectureWbResyncTimer = setInterval(() => {
            if (!lectureIsTeacher() || liveLectureState.view !== 'whiteboard') { lectureWbResyncSet(false); return; }
            broadcastLectureSignal({ type: 'view', view: 'whiteboard', strokes: wbCompactStrokes() });
          }, 6000);
        }

        function handleLectureSignal(payload){
          if (!liveLectureState.connected || payload.lectureId !== liveLectureState.lectureId) return;
          if (payload.type === 'rtc-offer' || payload.type === 'rtc-answer' || payload.type === 'rtc-ice') {
            if (payload.to !== myLecturePeerId || !payload.from) return;
            const peerId = payload.from;
            const pc = ensureLecturePeerConnection(peerId);
            const ns = lectureNegState[peerId] || (lectureNegState[peerId] = { making: false, ignore: false });
            if (payload.type === 'rtc-offer') {
              const polite = myLecturePeerId < peerId;
              const collision = ns.making || pc.signalingState !== 'stable';
              ns.ignore = !polite && collision;
              if (ns.ignore) return;
              pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
                .then(() => { lectureRemoteDescSet[peerId] = true; return flushLecturePendingIce(peerId, pc); })
                .then(() => pc.createAnswer())
                .then(answer => pc.setLocalDescription(answer).then(() => {
                  broadcastLectureSignal({ type: 'rtc-answer', to: peerId, sdp: pc.localDescription });
                }))
                .catch(() => {});
            } else if (payload.type === 'rtc-answer') {
              if (pc.signalingState !== 'have-local-offer') return;
              pc.setRemoteDescription(new RTCSessionDescription(payload.sdp)).then(() => {
                lectureRemoteDescSet[peerId] = true;
                flushLecturePendingIce(peerId, pc);
              }).catch(() => {});
            } else if (payload.type === 'rtc-ice') {
              if (lectureRemoteDescSet[peerId]) { pc.addIceCandidate(payload.candidate).catch(() => {}); }
              else { lecturePendingIce[peerId] = lecturePendingIce[peerId] || []; lecturePendingIce[peerId].push(payload.candidate); }
            }
            return;
          }
          if (payload.type === 'reaction') {
            addLectureFloatingReaction(payload.id, payload.icon, payload.name, payload.big);
            return;
          }
          if (payload.type === 'comment') {
            addLectureFloatingComment(payload.id, payload.text, payload.name);
            return;
          }
          if (payload.type === 'mute-all') {
            // Only the teacher's mute-all counts
            const sender = lecturePresence[payload.from];
            if (lectureIsTeacher() || !sender || !sender.isTeacher) return;
            if (!liveLectureState.muted) {
              liveLectureState.muted = true;
              applyLectureTrackStates();
              updateLectureLocalBadges();
              updateLectureControlBarButtons();
              updateLecturePresenceTrack();
              updateLectureInlinePanel();
              if (typeof updateMinimizedCallBanner === 'function') updateMinimizedCallBanner();
              callToast('Your moderator muted everyone');
            }
            return;
          }
          if (payload.type === 'unmute-all') {
            const sender = lecturePresence[payload.from];
            if (lectureIsTeacher() || !sender || !sender.isTeacher) return;
            if (liveLectureState.muted) {
              liveLectureState.muted = false;
              applyLectureTrackStates();
              updateLectureLocalBadges();
              updateLectureControlBarButtons();
              updateLecturePresenceTrack();
              updateLectureInlinePanel();
              if (typeof updateMinimizedCallBanner === 'function') updateMinimizedCallBanner();
              callToast('Your moderator unmuted everyone');
            }
            return;
          }
          if (payload.type === 'screen-share') {
            const peerId = payload.from;
            if (peerId && lecturePresence[peerId]) {
              lecturePresence[peerId].sharingScreen = !!payload.active;
              updateLectureStageContent();
            }
            return;
          }
          if (payload.type === 'recording') {
            if (!lectureIsTeacher()) pushInAppNotification(payload.on ? 'This lecture is being recorded' : 'Recording stopped', payload.on ? 'The lecturer is recording this session.' : '');
            return;
          }
          if (payload.type === 'end') {
            endLecture(true);
            openAppAlertModal('Your moderator ended the session.');
            return;
          }
          if (lectureIsTeacher()) return; 
          if (payload.type === 'slides') { lectureReceiveSlides(payload); return; }
          if (payload.type === 'slide-page') {
            if (lectureSlides && payload.current !== lectureSlides.current) { lectureSlides.current = payload.current; if (liveLectureState.view === 'slides') rerenderLectureScreen(); }
            else if (!lectureSlides) lectureSlidesPendingPage = payload.current;
            return;
          }
          if (payload.type === 'view') {
            const _prevView = liveLectureState.view;
            if (Array.isArray(payload.strokes)) whiteboardStrokes = payload.strokes.slice();
            if (payload.view === 'whiteboard' && _prevView === 'whiteboard') { try { redrawWhiteboard(); } catch (e) {} return; }
            if (payload.view !== _prevView && typeof callToast === 'function') {
              if (payload.view === 'whiteboard') callToast('Your moderator is using the whiteboard');
              else if (_prevView === 'whiteboard') callToast('Your moderator closed the whiteboard');
            }
            if (payload.view === 'whiteboard') { try { closeLectureSheets(); } catch (e) {} }
            liveLectureState.view = payload.view;
            rerenderLectureScreen();
            if (payload.view === 'whiteboard') setTimeout(initWhiteboardCanvas, 0);
          } else if (payload.type === 'wb-strokes') {
            whiteboardStrokes = payload.strokes.slice();
            redrawWhiteboard();
          } else if (payload.type === 'attachment-add') {
            handleRemoteAttachmentAdd(payload);
          } else if (payload.type === 'attachment-remove') {
            const a = lectureAttachments.find(x => x.id === payload.id);
            if (a && a.url) URL.revokeObjectURL(a.url);
            if (lecturePreview && a && lecturePreview.url === a.url) closeFilePreview();
            lectureAttachments = lectureAttachments.filter(x => x.id !== payload.id);
            rerenderLectureScreen();
          } else if (payload.type === 'attachment-open') {
            const a = lectureAttachments.find(x => x.id === payload.id);
            if (a) openLectureAttachment(a.id);
            else pendingAutoOpenAttachmentId = payload.id;
          }
        }

        let pendingAutoOpenAttachmentId = null;
        async function handleRemoteAttachmentAdd(payload){
          if (lectureAttachments.some(x => x.id === payload.id)) return; 
          const placeholder = { id: payload.id, name: payload.name, kind: payload.kind, file: null, url: null, status: 'loading' };
          lectureAttachments.push(placeholder);
          rerenderLectureScreen();
          try {
            const { file, url } = await materializeRemoteLectureFile(payload.remoteUrl);
            const a = lectureAttachments.find(x => x.id === payload.id);
            if (!a) return; 
            a.file = file; a.url = url; a.status = 'ready';
            rerenderLectureScreen();
            if (pendingAutoOpenAttachmentId === payload.id) {
              pendingAutoOpenAttachmentId = null;
              openLectureAttachment(payload.id);
            }
          } catch (err) {
            const a = lectureAttachments.find(x => x.id === payload.id);
            if (a) { a.status = 'error'; rerenderLectureScreen(); }
          }
        }

        let whiteboardStrokes = [];
        let whiteboardTool = 'pen';
        let whiteboardColor = '#111827';
        let whiteboardDrawState = null;
        let whiteboardCtx = null;
        let whiteboardPrevTool = null; 
        let whiteboardAttachment = null; 
        const WHITEBOARD_COLORS = ['#111827','#dc2626','#2563eb','#16a34a','#f59e0b','#7c3aed'];

        // ---- Lecture whiteboard: tools, drawing, undo/clear ----
        function wbExtraToolSvg(t){
          const d = t === 'select'
            ? '<path d="M5 3l14 7-6 2-2 6z"/>'
            : '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-3a1.5 1.5 0 0 1 2.5-1.5L8 14"/>';
          return `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
        }
        function wbToolIcon(t){
          return { pen: 'penTool', square: 'square', circle: 'circle', line: 'lineTool', text: 'textTool', eraser: 'eraser' }[t] || 'penTool';
        }

        const WB_TOOL_LABELS = { select: 'Select and move', hand: 'Pan (move around)', pen: 'Pen (freehand)', square: 'Square', circle: 'Circle', line: 'Line', text: 'Text', eraser: 'Eraser' };

        function lectureWhiteboardHTML(){
          const isTeacher = lectureIsTeacher();
          return `
            <div class="flex-1 flex flex-col bg-white min-h-0" style="margin:0 10px 10px;border-radius:22px;overflow:hidden;color:#1f2937;">
              ${isTeacher ? `
              <div class="flex items-center gap-2 px-3 py-2 bg-white border-b border-gray-200 overflow-x-auto flex-shrink-0">
                ${['select','hand','pen','square','circle','line','text','eraser'].map(t => `
                  <button onclick="wbSetTool('${t}')" title="${WB_TOOL_LABELS[t]}" class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style="${whiteboardTool === t ? `background:${NAVY};color:#ffffff;box-shadow:0 0 0 2px ${NAVY}55;` : 'background:#f3f4f6;color:#4b5563;'}">${(t === 'select' || t === 'hand') ? wbExtraToolSvg(t) : Icon(wbToolIcon(t), t === 'text' ? 'w-5 h-5' : 'w-4 h-4')}</button>`).join('')}
                <div class="w-px h-6 bg-gray-200 flex-shrink-0 mx-1"></div>
                ${WHITEBOARD_COLORS.map(c => `
                  <button onclick="wbSetColor('${c}')" class="w-6 h-6 rounded-full flex-shrink-0" style="background:${c};${whiteboardColor === c ? `box-shadow:0 0 0 2px #fff, 0 0 0 4px ${NAVY};` : ''}"></button>`).join('')}
                <div class="w-px h-6 bg-gray-200 flex-shrink-0 mx-1"></div>
                <button onclick="wbUndo()" title="Undo" class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-100 text-gray-600">${Icon('undo','w-4 h-4')}</button>
                <button onclick="wbToggleDeleteSelect()" title="${whiteboardTool === 'delete' ? 'Cancel' : 'Select area to delete'}" class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style="${whiteboardTool === 'delete' ? `background:${NAVY};color:#ffffff;box-shadow:0 0 0 2px ${NAVY}55;` : 'background:#f3f4f6;color:#4b5563;'}">${Icon('trash','w-4 h-4')}</button>
                <div class="w-px h-6 bg-gray-200 flex-shrink-0 mx-1"></div>
                <button onclick="wbAttachFile()" title="Attach PPTX/PDF" class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-100 text-gray-600">${Icon('paperclip','w-4 h-4')}</button>
                <input type="file" id="wb-attach-input" accept=".pdf,.pptx" class="hidden" onchange="handleWbAttachFile(event)">
              </div>` : `
              <div class="flex items-center gap-2 px-3 py-2 bg-white border-b border-gray-200 flex-shrink-0">
                <span class="text-xs font-semibold text-gray-400">Your moderator is presenting the whiteboard</span>
              </div>`}
              <div id="lecture-whiteboard-stage" class="flex-1 relative bg-white overflow-hidden" style="background-image:radial-gradient(circle, #cbd5e1 1.2px, transparent 1.4px);background-size:28px 28px;background-position:${wbView.x % 28}px ${wbView.y % 28}px;">
                <canvas id="lecture-whiteboard-canvas" class="absolute inset-0 w-full h-full" style="touch-action:none;"></canvas>
                <div class="absolute flex items-center gap-1 rounded-full" style="top:10px;right:10px;background:rgba(255,255,255,0.92);box-shadow:0 2px 10px rgba(15,23,42,0.14);padding:3px;z-index:4;">
                  <button onclick="wbZoomBy(1/1.25)" title="Zoom out" class="w-8 h-8 rounded-full flex items-center justify-center text-gray-600 font-bold text-lg" style="line-height:1;">&minus;</button>
                  <button onclick="wbFitView()" title="Fit everything" id="wb-zoom-pct" class="text-xs font-bold text-gray-600 px-1" style="min-width:42px;">${Math.round(wbView.k * 100)}%</button>
                  <button onclick="wbZoomBy(1.25)" title="Zoom in" class="w-8 h-8 rounded-full flex items-center justify-center text-gray-600 font-bold text-lg" style="line-height:1;">+</button>
                </div>
                <button id="wb-sel-del" onclick="wbDeleteSelected()" title="Delete" class="absolute w-9 h-9 rounded-full items-center justify-center text-white" style="display:none;background:#dc2626;box-shadow:0 4px 12px rgba(220,38,38,0.4);z-index:4;">${Icon('trash','w-4 h-4')}</button>
              </div>
            </div>`;
        }

        function wbAttachFile(){
          const input = document.getElementById('wb-attach-input');
          if (input) input.click();
        }

        function handleWbAttachFile(event){
          const file = event.target.files && event.target.files[0];
          event.target.value = '';
          if (!file) return;
          const ext = (file.name.split('.').pop() || '').toLowerCase();
          if (ext !== 'pdf' && ext !== 'pptx') { openAppAlertModal('Please choose a PDF or PPTX file to attach.'); return; }
          whiteboardAttachment = { name: file.name, file, url: URL.createObjectURL(file) };
          rerenderLectureScreen();
        }

        function openWhiteboardAttachmentPreview(){
          if (!whiteboardAttachment) return;
          lectureResourcesPanelOpen = false;
          openFilePreview(whiteboardAttachment.name, whiteboardAttachment.url, whiteboardAttachment.file);
        }

        function wbRemoveAttachment(){
          if (whiteboardAttachment && whiteboardAttachment.url) URL.revokeObjectURL(whiteboardAttachment.url);
          if (lecturePreview && whiteboardAttachment && lecturePreview.url === whiteboardAttachment.url) closeFilePreview();
          whiteboardAttachment = null;
          rerenderLectureScreen();
        }

        // ---- Endless whiteboard: world coordinates + a pan/zoom view, select-and-move, pinch/scroll ----
        let wbView = { x: 0, y: 0, k: 1 };
        let wbSel = null;            // the selected stroke (object reference)
        let wbActions = [];          // undo history: adds and moves
        let wbPointers = new Map();  // active pointers on the canvas (for pinch/pan)
        let wbGesture = null;        // two-finger pinch/pan
        let wbPanState = null;       // one-finger / mouse pan
        const WB_MIN_K = 0.2, WB_MAX_K = 4;

        function wbCanvasCursor(){
          if (whiteboardTool === 'hand') return 'grab';
          if (whiteboardTool === 'select') return 'default';
          return whiteboardTool === 'text' ? 'text' : 'crosshair';
        }

        let wbWindowPointerUpWired = false;

        function initWhiteboardCanvas(){
          const canvas = document.getElementById('lecture-whiteboard-canvas');
          if (!canvas) return;
          const parent = canvas.parentElement;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.max(1, Math.round(parent.clientWidth * dpr));
          canvas.height = Math.max(1, Math.round(parent.clientHeight * dpr));
          canvas.style.cursor = wbCanvasCursor();
          canvas.style.touchAction = 'none';
          whiteboardCtx = canvas.getContext('2d');
          redrawWhiteboard();
          if (!canvas.dataset.wired) {
            canvas.dataset.wired = '1';
            canvas.addEventListener('pointerdown', wbPointerDown);
            canvas.addEventListener('pointermove', wbPointerMove);
            canvas.addEventListener('pointercancel', wbPointerUp);
            canvas.addEventListener('wheel', wbWheel, { passive: false });
            if (!wbWindowPointerUpWired) {
              wbWindowPointerUpWired = true;
              window.addEventListener('pointerup', wbPointerUp);
              window.addEventListener('keydown', wbKeyDown);
            }
          }
        }

        function wbDpr(){ return whiteboardCtx ? (whiteboardCtx.canvas.width / Math.max(1, whiteboardCtx.canvas.clientWidth)) : 1; }
        // Screen (CSS px inside the stage) to world and back
        function wbScreenPoint(e){
          const canvas = document.getElementById('lecture-whiteboard-canvas');
          const rect = canvas.getBoundingClientRect();
          return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
        function wbToWorld(sp){ return { x: (sp.x - wbView.x) / wbView.k, y: (sp.y - wbView.y) / wbView.k }; }
        function wbCanvasPoint(e){ return wbToWorld(wbScreenPoint(e)); }

        function wbDistToSeg(px, py, ax, ay, bx, by){
          const dx = bx - ax, dy = by - ay;
          const l2 = dx * dx + dy * dy;
          let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const cx = ax + t * dx, cy = ay + t * dy;
          return Math.hypot(px - cx, py - cy);
        }
        function wbHitTest(p){
          const tol = Math.max(8, 14 / wbView.k);
          for (let i = whiteboardStrokes.length - 1; i >= 0; i--) {
            const s = whiteboardStrokes[i];
            if (s.tool === 'eraser' || s.tool === 'delete') continue;
            if (s.tool === 'pen') {
              const pts = s.points || [];
              if (pts.length === 1 && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) <= tol) return s;
              for (let q = 1; q < pts.length; q++) if (wbDistToSeg(p.x, p.y, pts[q - 1].x, pts[q - 1].y, pts[q].x, pts[q].y) <= tol) return s;
            } else if (s.tool === 'line') {
              if (wbDistToSeg(p.x, p.y, s.x0, s.y0, s.x1, s.y1) <= tol) return s;
            } else if (s.tool === 'square') {
              const b = wbStrokeBounds(s);
              if (b && p.x >= b.minX - tol && p.x <= b.maxX + tol && p.y >= b.minY - tol && p.y <= b.maxY + tol) return s;
            } else if (s.tool === 'circle') {
              const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
              const rx = Math.abs(s.x1 - s.x0) / 2 + tol, ry = Math.abs(s.y1 - s.y0) / 2 + tol;
              if (Math.pow((p.x - cx) / rx, 2) + Math.pow((p.y - cy) / ry, 2) <= 1) return s;
            } else if (s.tool === 'text') {
              const b = wbStrokeBounds(s);
              if (b && p.x >= b.minX - tol && p.x <= b.maxX + tol && p.y >= b.minY - tol && p.y <= b.maxY + tol) return s;
            }
          }
          return null;
        }
        function wbMoveStroke(s, dx, dy){
          if (s.tool === 'pen' || s.tool === 'eraser') s.points.forEach(pt => { pt.x += dx; pt.y += dy; });
          else if (s.tool === 'text') { s.x += dx; s.y += dy; }
          else { s.x0 += dx; s.x1 += dx; s.y0 += dy; s.y1 += dy; }
        }

        function wbPointerDown(e){
          if (liveLectureState.view !== 'whiteboard') return;
          if (document.getElementById('wb-text-input')) return;
          if (e.cancelable) e.preventDefault();
          const canvas = e.currentTarget;
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          const sp = wbScreenPoint(e);
          wbPointers.set(e.pointerId, sp);
          // A second finger turns whatever is happening into a pinch/pan of the view
          if (wbPointers.size === 2) {
            whiteboardDrawState = null; wbPanState = null; wbMoveState = null;
            const pts = Array.from(wbPointers.values());
            const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
            wbGesture = { d0: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)), k0: wbView.k, wx: (cx - wbView.x) / wbView.k, wy: (cy - wbView.y) / wbView.k };
            redrawWhiteboard();
            return;
          }
          if (wbPointers.size > 2) return;
          const isTeacher = lectureIsTeacher();
          const wantsPan = e.button === 1 || wbSpaceDown || whiteboardTool === 'hand' || !isTeacher;
          if (wantsPan) { wbPanState = { sx: sp.x, sy: sp.y, vx: wbView.x, vy: wbView.y }; wbSetCursor('grabbing'); return; }
          const p = wbToWorld(sp);
          if (whiteboardTool === 'select') {
            const hit = wbHitTest(p);
            if (hit) {
              wbSel = hit;
              wbMoveState = { s: hit, last: p, dx: 0, dy: 0 };
              redrawWhiteboard();
            } else {
              wbSel = null;
              wbPanState = { sx: sp.x, sy: sp.y, vx: wbView.x, vy: wbView.y };
              redrawWhiteboard();
            }
            return;
          }
          if (whiteboardTool === 'text') {
            wbStartTextInput(p, sp);
            return;
          }
          wbSel = null;
          whiteboardDrawState = { tool: whiteboardTool, color: whiteboardTool === 'eraser' ? '#ffffff' : whiteboardColor, points: [p], x0: p.x, y0: p.y, x1: p.x, y1: p.y };
        }
        let wbMoveState = null;
        let wbSpaceDown = false;
        function wbSetCursor(c){ const cv = document.getElementById('lecture-whiteboard-canvas'); if (cv) cv.style.cursor = c; }

        function wbKeyDown(e){
          if (liveLectureState.view !== 'whiteboard' || !document.getElementById('lecture-whiteboard-canvas')) return;
          const tag = (e.target && e.target.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
          if ((e.key === 'Delete' || e.key === 'Backspace') && wbSel && lectureIsTeacher()) { e.preventDefault(); wbDeleteSelected(); }
          else if (e.key === 'Escape' && wbSel) { wbSel = null; redrawWhiteboard(); }
        }

        function wbStartTextInput(p, sp){
          const stage = document.getElementById('lecture-whiteboard-stage');
          if (!stage) return;
          const input = document.createElement('input');
          input.type = 'text';
          input.id = 'wb-text-input';
          input.placeholder = 'Type...';
          const fs = Math.max(12, Math.round(20 * wbView.k));
          input.style.cssText = `position:absolute;left:${sp.x}px;top:${sp.y - fs * 0.7}px;background:transparent;border:1px dashed ${whiteboardColor};outline:none;font:${fs}px Montserrat, sans-serif;color:${whiteboardColor};padding:2px 4px;z-index:5;`;
          const commit = () => {
            const text = input.value.trim();
            if (input.parentNode) input.parentNode.removeChild(input);
            if (text) {
              const st = { tool: 'text', color: whiteboardColor, x: p.x, y: p.y, text };
              whiteboardStrokes.push(st); wbActions.push({ k: 'add', s: st });
              redrawWhiteboard(); wbSyncStrokes();
            }
          };
          input.addEventListener('keydown', ev => {
            if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
            else if (ev.key === 'Escape') { input.value = ''; input.blur(); }
          });
          input.addEventListener('blur', commit);
          stage.appendChild(input);
          input.focus();
        }

        function wbPointerMove(e){
          if (!wbPointers.has(e.pointerId)) return;
          const sp = wbScreenPoint(e);
          wbPointers.set(e.pointerId, sp);
          if (wbGesture && wbPointers.size >= 2) {
            const pts = Array.from(wbPointers.values());
            const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
            const d = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
            const k = Math.max(WB_MIN_K, Math.min(WB_MAX_K, wbGesture.k0 * d / wbGesture.d0));
            wbView.k = k; wbView.x = cx - wbGesture.wx * k; wbView.y = cy - wbGesture.wy * k;
            redrawWhiteboard();
            return;
          }
          if (wbPanState) {
            wbView.x = wbPanState.vx + (sp.x - wbPanState.sx);
            wbView.y = wbPanState.vy + (sp.y - wbPanState.sy);
            redrawWhiteboard();
            return;
          }
          if (wbMoveState) {
            const p = wbToWorld(sp);
            const dx = p.x - wbMoveState.last.x, dy = p.y - wbMoveState.last.y;
            wbMoveStroke(wbMoveState.s, dx, dy);
            wbMoveState.last = p; wbMoveState.dx += dx; wbMoveState.dy += dy;
            redrawWhiteboard();
            return;
          }
          if (!whiteboardDrawState) return;
          const p = wbToWorld(sp);
          if (whiteboardDrawState.tool === 'pen' || whiteboardDrawState.tool === 'eraser') whiteboardDrawState.points.push(p);
          else { whiteboardDrawState.x1 = p.x; whiteboardDrawState.y1 = p.y; }
          redrawWhiteboard(whiteboardDrawState);
        }

        function wbPointerUp(e){
          if (e && e.pointerId !== undefined) wbPointers.delete(e.pointerId);
          if (wbGesture) { if (wbPointers.size < 2) wbGesture = null; wbUpdateZoomUI(); return; }
          if (wbPanState) { wbPanState = null; wbSetCursor(wbCanvasCursor()); wbUpdateZoomUI(); return; }
          if (wbMoveState) {
            const m = wbMoveState; wbMoveState = null;
            if (Math.abs(m.dx) > 0.5 || Math.abs(m.dy) > 0.5) {
              wbActions.push({ k: 'move', s: m.s, dx: m.dx, dy: m.dy });
              wbSyncStrokes();
            }
            return;
          }
          if (!whiteboardDrawState) return;
          if (whiteboardDrawState.tool === 'delete') {
            wbDeleteInRegion(whiteboardDrawState);
            whiteboardDrawState = null;
            whiteboardTool = whiteboardPrevTool || 'pen';
            whiteboardPrevTool = null;
            rerenderLectureScreen();
            return;
          }
          const done = whiteboardDrawState;
          whiteboardStrokes.push(done);
          wbActions.push({ k: 'add', s: done });
          whiteboardDrawState = null;
          wbSyncStrokes();
        }

        function wbWheel(e){
          if (liveLectureState.view !== 'whiteboard') return;
          e.preventDefault();
          const sp = wbScreenPoint(e);
          if (e.ctrlKey || e.metaKey) {
            const k = Math.max(WB_MIN_K, Math.min(WB_MAX_K, wbView.k * Math.exp(-e.deltaY * 0.01)));
            const w = wbToWorld(sp);
            wbView.k = k; wbView.x = sp.x - w.x * k; wbView.y = sp.y - w.y * k;
          } else {
            wbView.x -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
            wbView.y -= e.shiftKey && !e.deltaX ? 0 : e.deltaY;
          }
          redrawWhiteboard();
        }

        function wbZoomBy(f){
          const canvas = document.getElementById('lecture-whiteboard-canvas');
          if (!canvas) return;
          const cx = canvas.clientWidth / 2, cy = canvas.clientHeight / 2;
          const w = wbToWorld({ x: cx, y: cy });
          const k = Math.max(WB_MIN_K, Math.min(WB_MAX_K, wbView.k * f));
          wbView.k = k; wbView.x = cx - w.x * k; wbView.y = cy - w.y * k;
          redrawWhiteboard();
        }
        // Fit everything drawn on screen, or go back to the start when the board is empty
        function wbFitView(){
          const canvas = document.getElementById('lecture-whiteboard-canvas');
          if (!canvas) return;
          let b = null;
          whiteboardStrokes.forEach(s => {
            const sb = wbStrokeBounds(s);
            if (!sb || s.tool === 'eraser') return;
            b = b ? { minX: Math.min(b.minX, sb.minX), minY: Math.min(b.minY, sb.minY), maxX: Math.max(b.maxX, sb.maxX), maxY: Math.max(b.maxY, sb.maxY) } : sb;
          });
          const cw = canvas.clientWidth, ch = canvas.clientHeight;
          if (!b) { wbView = { x: 0, y: 0, k: 1 }; }
          else {
            const pad = 40, w = Math.max(40, b.maxX - b.minX), h = Math.max(40, b.maxY - b.minY);
            const k = Math.max(WB_MIN_K, Math.min(1.5, Math.min((cw - pad * 2) / w, (ch - pad * 2) / h)));
            wbView = { k, x: (cw - w * k) / 2 - b.minX * k, y: (ch - h * k) / 2 - b.minY * k };
          }
          redrawWhiteboard();
        }

        function wbUpdateZoomUI(){
          const z = document.getElementById('wb-zoom-pct');
          if (z) z.textContent = Math.round(wbView.k * 100) + '%';
          // The dot grid follows the view so the board feels endless
          const stage = document.getElementById('lecture-whiteboard-stage');
          if (stage) {
            const g = 28 * wbView.k;
            stage.style.backgroundSize = g + 'px ' + g + 'px';
            stage.style.backgroundPosition = (wbView.x % g) + 'px ' + (wbView.y % g) + 'px';
          }
          // Delete button above the selected shape
          const del = document.getElementById('wb-sel-del');
          if (del) {
            const b = wbSel ? wbStrokeBounds(wbSel) : null;
            if (b && lectureIsTeacher()) {
              del.style.display = 'flex';
              const x = Math.max(8, Math.min((wbView.x + b.maxX * wbView.k), (whiteboardCtx ? whiteboardCtx.canvas.clientWidth : 9999) - 44));
              const y = Math.max(8, wbView.y + b.minY * wbView.k - 46);
              del.style.left = x + 'px'; del.style.top = y + 'px';
            } else del.style.display = 'none';
          }
        }

        function wbDeleteSelected(){
          if (!wbSel) return;
          whiteboardStrokes = whiteboardStrokes.filter(s => s !== wbSel);
          wbSel = null;
          redrawWhiteboard();
          wbSyncStrokes();
        }

        function redrawWhiteboard(preview){
          if (!whiteboardCtx) return;
          const canvas = whiteboardCtx.canvas;
          const dpr = wbDpr();
          whiteboardCtx.setTransform(1, 0, 0, 1, 0, 0);
          whiteboardCtx.clearRect(0, 0, canvas.width, canvas.height);
          whiteboardCtx.setTransform(dpr * wbView.k, 0, 0, dpr * wbView.k, dpr * wbView.x, dpr * wbView.y);
          // Keep the selection pointing at a stroke that still exists (the board can be replaced remotely)
          if (wbSel && whiteboardStrokes.indexOf(wbSel) < 0) wbSel = null;
          whiteboardStrokes.forEach(s => drawWhiteboardItem(whiteboardCtx, s));
          if (preview) drawWhiteboardItem(whiteboardCtx, preview);
          if (wbSel) {
            const b = wbStrokeBounds(wbSel);
            if (b) {
              const pad = 8 / wbView.k;
              whiteboardCtx.save();
              whiteboardCtx.setLineDash([6 / wbView.k, 4 / wbView.k]);
              whiteboardCtx.strokeStyle = '#2563eb'; whiteboardCtx.lineWidth = 1.5 / wbView.k;
              whiteboardCtx.fillStyle = 'rgba(37,99,235,0.06)';
              whiteboardCtx.fillRect(b.minX - pad, b.minY - pad, b.maxX - b.minX + pad * 2, b.maxY - b.minY + pad * 2);
              whiteboardCtx.strokeRect(b.minX - pad, b.minY - pad, b.maxX - b.minX + pad * 2, b.maxY - b.minY + pad * 2);
              whiteboardCtx.restore();
            }
          }
          wbUpdateZoomUI();
        }

        function drawWhiteboardItem(ctx, s){
          if (s.tool === 'delete') {
            const x = Math.min(s.x0, s.x1), y = Math.min(s.y0, s.y1);
            const w = Math.abs(s.x1 - s.x0), h = Math.abs(s.y1 - s.y0);
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.5;
            ctx.fillStyle = 'rgba(220,38,38,0.1)';
            ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
            ctx.restore();
            return;
          }
          ctx.save();
          ctx.strokeStyle = s.color; ctx.fillStyle = s.color;
          ctx.lineWidth = s.tool === 'eraser' ? 18 : 3;
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          // The eraser really rubs out, so the dotted background shows through
          if (s.tool === 'eraser') ctx.globalCompositeOperation = 'destination-out';
          if (s.tool === 'pen' || s.tool === 'eraser') {
            if (s.points.length < 2) { ctx.beginPath(); ctx.arc(s.points[0].x, s.points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
            ctx.beginPath(); ctx.moveTo(s.points[0].x, s.points[0].y);
            s.points.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
            ctx.stroke();
          } else if (s.tool === 'square') {
            ctx.strokeRect(Math.min(s.x0, s.x1), Math.min(s.y0, s.y1), Math.abs(s.x1 - s.x0), Math.abs(s.y1 - s.y0));
          } else if (s.tool === 'circle') {
            const rx = Math.abs(s.x1 - s.x0) / 2, ry = Math.abs(s.y1 - s.y0) / 2;
            ctx.beginPath(); ctx.ellipse((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, rx || 0.01, ry || 0.01, 0, 0, Math.PI * 2); ctx.stroke();
          } else if (s.tool === 'line') {
            ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke();
          } else if (s.tool === 'text') {
            ctx.font = '20px Montserrat, sans-serif'; ctx.fillText(s.text, s.x, s.y);
          }
          ctx.restore();
        }

        function wbSetTool(t){ whiteboardTool = t; rerenderLectureScreen(); }
        function wbSetColor(c){ whiteboardColor = c; rerenderLectureScreen(); }
        function wbUndo(){
          let done = false;
          while (wbActions.length && !done) {
            const a = wbActions.pop();
            if (a.k === 'move') {
              if (whiteboardStrokes.indexOf(a.s) < 0) continue;
              wbMoveStroke(a.s, -a.dx, -a.dy); done = true;
            } else {
              const at = whiteboardStrokes.indexOf(a.s);
              if (at < 0) continue;
              whiteboardStrokes.splice(at, 1); done = true;
            }
          }
          if (!done) whiteboardStrokes.pop();
          wbSel = null;
          redrawWhiteboard(); wbSyncStrokes();
        }
        function wbClear(){ openAppConfirmModal('Clear the whiteboard?', '', 'Clear', function(){ whiteboardStrokes = []; wbSel = null; wbActions = []; redrawWhiteboard(); wbSyncStrokes(); }); }

        function wbToggleDeleteSelect(){
          if (whiteboardTool === 'delete') {
            whiteboardTool = whiteboardPrevTool || 'pen';
            whiteboardPrevTool = null;
          } else {
            whiteboardPrevTool = whiteboardTool;
            whiteboardTool = 'delete';
          }
          rerenderLectureScreen();
        }

        function wbStrokeBounds(s){
          if (s.tool === 'pen' || s.tool === 'eraser') {
            if (!s.points || !s.points.length) return null;
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            s.points.forEach(p => { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); });
            return { minX, minY, maxX, maxY };
          }
          if (s.tool === 'square' || s.tool === 'circle' || s.tool === 'line') {
            return { minX: Math.min(s.x0, s.x1), minY: Math.min(s.y0, s.y1), maxX: Math.max(s.x0, s.x1), maxY: Math.max(s.y0, s.y1) };
          }
          if (s.tool === 'text') {
            let w = s.text.length * 11;
            if (whiteboardCtx) { whiteboardCtx.font = '20px Montserrat, sans-serif'; w = whiteboardCtx.measureText(s.text).width; }
            return { minX: s.x, minY: s.y - 20, maxX: s.x + w, maxY: s.y + 6 };
          }
          return null;
        }

        function wbDeleteInRegion(sel){
          const rx0 = Math.min(sel.x0, sel.x1), rx1 = Math.max(sel.x0, sel.x1);
          const ry0 = Math.min(sel.y0, sel.y1), ry1 = Math.max(sel.y0, sel.y1);
          if (rx1 - rx0 < 4 && ry1 - ry0 < 4) return;
          const before = whiteboardStrokes.length;
          whiteboardStrokes = whiteboardStrokes.filter(s => {
            const b = wbStrokeBounds(s);
            if (!b) return true;
            const intersects = !(b.maxX < rx0 || b.minX > rx1 || b.maxY < ry0 || b.minY > ry1);
            return !intersects;
          });
          if (whiteboardStrokes.length !== before) wbSyncStrokes();
        }

        let lectureSlides = null; 

        // ---- Lecture slide upload + navigation (present mode) ----
        function handleLectureSlideFile(event){
          const file = event.target.files && event.target.files[0];
          event.target.value = '';
          if (!file) return;
          const ext = (file.name.split('.').pop() || '').toLowerCase();
          if (ext === 'pdf') loadPdfSlides(file);
          else if (ext === 'pptx') loadPptxSlides(file);
          else openAppAlertModal('Please choose a PDF or PPTX file to present.');
        }

        async function loadPdfSlides(file){
          try {
            if (!(await lectureEnsureSlideLibs())) throw new Error('the PDF viewer is still loading, try again');
            const buf = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
            lectureSlides = { type: 'pdf', pdfDoc: pdf, total: pdf.numPages, current: 1, fileName: file.name };
            setLectureView('slides');
            lectureUploadAndAnnounceSlides(file, 'pdf');
          } catch (err) {
            openAppAlertModal('Could not open this PDF: ' + err.message);
          }
        }

        async function loadPptxSlides(file){
          try {
            if (!(await lectureEnsureSlideLibs())) throw new Error('the viewer is still loading, try again');
            const zip = await JSZip.loadAsync(file);
            const deck = await pptxParseDeck(zip);
            if (!deck.slides.length) throw new Error('No slides found in this file');
            const slides = deck.slides;
            lectureSlides = { type: 'pptx', slides, w: deck.w, h: deck.h, current: 0, fileName: file.name };
            setLectureView('slides');
            lectureUploadAndAnnounceSlides(file, 'pptx');
          } catch (err) {
            openAppAlertModal('Could not read this PPTX file: ' + err.message);
          }
        }

        let lectureSlideRenderTask = null, lectureSlideRenderQueued = false;
        async function renderPdfSlidePage(){
          if (!lectureSlides || lectureSlides.type !== 'pdf') return;
          // Flipping quickly used to start a second render on the same canvas, which pdf.js rejects
          // (the slide then stayed on the old page). Cancel the old one and draw the latest.
          if (lectureSlideRenderTask) { lectureSlideRenderQueued = true; try { lectureSlideRenderTask.cancel(); } catch (e) {} return; }
          const canvas = document.getElementById('lecture-slide-canvas');
          if (!canvas) return;
          try {
            const page = await lectureSlides.pdfDoc.getPage(lectureSlides.current);
            const container = canvas.parentElement;
            const unscaled = page.getViewport({ scale: 1 });
            const scale = Math.max(0.1, Math.min(container.clientWidth / unscaled.width, container.clientHeight / unscaled.height)) || 1;
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            lectureSlideRenderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport });
            await lectureSlideRenderTask.promise;
          } catch (e) { /* cancelled by a newer page */ }
          lectureSlideRenderTask = null;
          if (lectureSlideRenderQueued) { lectureSlideRenderQueued = false; renderPdfSlidePage(); }
        }

        function lectureSlideNav(dir){
          if (!lectureSlides || !lectureIsTeacher()) return;
          if (lectureSlides.type === 'pdf') {
            const next = lectureSlides.current + dir;
            if (next < 1 || next > lectureSlides.total) return;
            lectureSlides.current = next;
          } else {
            const next = lectureSlides.current + dir;
            if (next < 0 || next >= lectureSlides.slides.length) return;
            lectureSlides.current = next;
          }
          rerenderLectureScreen();
          if (lectureIsTeacher()) {
            broadcastLectureSignal({ type: 'slide-page', current: lectureSlides.current });
            // Resend once shortly after in case the first message was dropped
            clearTimeout(lectureSlidePageRetry);
            lectureSlidePageRetry = setTimeout(() => {
              if (lectureIsTeacher() && lectureSlides && liveLectureState.view === 'slides') broadcastLectureSignal({ type: 'slide-page', current: lectureSlides.current });
            }, 600);
          }
        }
        let lectureSlidePageRetry = null;

        function lectureSlidesHTML(){
          if (!lectureSlides) {
            return `
              <div class="flex-1 flex flex-col items-center justify-center text-white/70 px-8 text-center gap-3">
                ${Icon('monitor','w-10 h-10')}
                <div class="text-sm">${lectureIsTeacher() ? 'Present a PDF or PowerPoint to the class' : 'Loading the slides…'}</div>
                ${lectureIsTeacher() ? `<button onclick="toggleLecturePresent()" class="text-sm font-bold px-4 py-2 rounded-full bg-white text-[${NAVY}]">Choose file</button>` : ''}
              </div>`;
          }
          if (lectureSlides.type === 'pdf') {
            return `
              <div class="flex-1 flex flex-col min-h-0">
                <div class="flex-1 flex items-center justify-center overflow-hidden p-2 min-h-0">
                  <canvas id="lecture-slide-canvas" class="max-w-full max-h-full bg-white rounded-lg shadow"></canvas>
                </div>
                <div class="flex items-center justify-center gap-4 pb-2 flex-shrink-0">
                  ${lectureIsTeacher() ? `<button onclick="lectureSlideNav(-1)" title="Previous" class="w-9 h-9 rounded-full cu-soft-btn no-circ lc-slide-arrow flex items-center justify-center">${IconBold('back','w-4 h-4')}</button>` : ''}
                  <div class="text-sm font-semibold text-white">Slide ${lectureSlides.current} / ${lectureSlides.total}</div>
                  ${lectureIsTeacher() ? `<button onclick="lectureSlideNav(1)" title="Next" class="w-9 h-9 rounded-full cu-soft-btn no-circ lc-slide-arrow flex items-center justify-center">${Icon('arrowRight','w-4 h-4')}</button>` : ''}
                </div>
              </div>`;
          }
          const slide = lectureSlides.slides[lectureSlides.current] || lectureSlides.slides[0];
          // Drawn like the real slide (pictures, colours, layout); plain text card only if drawing failed
          const stage = (slide.html && lectureSlides.w)
            ? `<div class="flex-1 min-h-0 p-2" style="min-height:0;">${pptxSlideStageHtml(slide, lectureSlides.w, lectureSlides.h)}</div>`
            : `<div class="flex-1 flex items-center justify-center p-3 min-h-0">
                <div class="w-full bg-white rounded-xl shadow p-6 flex flex-col overflow-y-auto" style="aspect-ratio:16/9;">
                  <div class="text-lg font-bold text-gray-800 mb-3">${escapeHtml(slide.title)}</div>
                  ${slide.bullets.length ? `<ul class="text-sm text-gray-600 space-y-1.5 list-disc pl-5">${slide.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
                </div>
              </div>`;
          return `
            <div class="flex-1 flex flex-col min-h-0">
              ${stage}
              <div class="flex items-center justify-center gap-4 pb-2 flex-shrink-0">
                ${lectureIsTeacher() ? `<button onclick="lectureSlideNav(-1)" title="Previous" class="w-9 h-9 rounded-full cu-soft-btn no-circ lc-slide-arrow flex items-center justify-center">${IconBold('back','w-4 h-4')}</button>` : ''}
                <div class="text-sm font-semibold text-white">Slide ${lectureSlides.current + 1} / ${lectureSlides.slides.length}</div>
                ${lectureIsTeacher() ? `<button onclick="lectureSlideNav(1)" title="Next" class="w-9 h-9 rounded-full cu-soft-btn no-circ lc-slide-arrow flex items-center justify-center">${Icon('arrowRight','w-4 h-4')}</button>` : ''}
              </div>
            </div>`;
        }

        // ---- Lecture bottom sheets (reactions/comments/more) ----
        function lectureSheetsRegionHTML(view){
          return `
            ${(lectureReactionsSheetOpen || lectureMoreSheetOpen || lecturePeopleSheetOpen) ? `<div onclick="closeLectureSheets()" class="cu-backdrop"></div>` : ''}
            ${lectureReactionsSheetOpen ? lectureReactionsSheetHTML() : ''}
            ${lectureMoreSheetOpen ? lectureMoreSheetHTML(view) : ''}
            ${lecturePeopleSheetOpen ? lecturePeopleSheetHTML() : ''}`;
        }

        function lectureCallHTML(){
          ensureCallUiStyles();
          const cls = lectureClassById(liveLectureState.classId);
          const isTeacher = cls && cls.role === 'teacher';
          const view = liveLectureState.view;
          const isWhiteboard = view === 'whiteboard';
          const headerLabel = view === 'whiteboard' ? 'Whiteboard' : (view === 'slides' ? (lectureSlides ? lectureSlides.fileName : 'Present') : (cls ? cls.name : 'Session'));
          const stageHTML = view === 'whiteboard' ? lectureWhiteboardHTML() : (view === 'slides' ? lectureSlidesHTML() : lectureGridHTML());
          const resourceCount = lectureAttachments.length + (whiteboardAttachment ? 1 : 0);
          const isDesktopLecture = window.innerWidth >= 1100;
          const peerCountTop = Object.keys(lecturePresence || {}).length + 1;
          return `
            <div id="lecture-call-screen" class="cu-screen${isDesktopLecture ? ' lc-desk' : ' lc-full'}${isWhiteboard ? ' lc-wb' : ''}" style="padding-top:${isDesktopLecture ? 'var(--top-safe-pad)' : '0'};">
              <span class="cw-page" aria-hidden="true" style="display:none;"></span>
              <input type="file" id="lecture-slide-input" accept=".pdf,.pptx" class="hidden" onchange="handleLectureSlideFile(event)">
              <input type="file" id="lecture-doc-input" accept=".pdf" class="hidden" onchange="handleLectureDocAttach(event)">
              <input type="file" id="lecture-media-input" accept="image/*,video/*" class="hidden" onchange="handleLectureMediaAttach(event)">
              ${isDesktopLecture ? (() => {
                // Desktop: the same breadcrumb page header as every other Workspace page (class name | page), with the live timer on the right
                const backFn = (isWhiteboard && isTeacher) ? 'toggleLectureWhiteboard()' : 'minimizeLecture()';
                const clsName = escapeHtml(String((cls && cls.name) || 'Course'));
                const pageName = view === 'whiteboard' ? 'Whiteboard' : (view === 'slides' ? escapeHtml(String(lectureSlides ? lectureSlides.fileName : 'Present')) : 'Live session');
                return `<div class="ws-hdr ws-hdr-s ov-dcrumb-hdr lc-dhdr"><div class="ws-crumb"><button type="button" onclick="${backFn}">${clsName}</button><i>|</i><b>${pageName}</b></div><div class="cu-status" style="flex-shrink:0;white-space:nowrap;"><span id="lecture-call-timer">${formatCallTime(liveLectureState.seconds)}</span> Live</div></div>`;
              })() : `<div class="cu-vtop lc-vtop">
                <button onclick="${(isWhiteboard && isTeacher) ? 'toggleLectureWhiteboard()' : 'minimizeLecture()'}" title="Shrink the session" aria-label="Shrink the session" class="cu-vc">${(view === 'whiteboard' || view === 'slides' || liveLectureState.screenSharing || Object.keys(lecturePresence || {}).some(id => lecturePresence[id].sharingScreen)) ? IconBold('back','w-6 h-6') : '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4l-6 6M14 5v5h5"/><path d="M4 20l6-6M10 19v-5H5"/></svg>'}</button>
                <span id="lecture-call-timer" style="display:none;">${formatCallTime(liveLectureState.seconds)}</span>
                <button onclick="openLecturePeopleSheet()" title="People" aria-label="People" class="cu-vc">${typeof membersOutlineIcon === 'function' ? String(membersOutlineIcon('')).replace('<svg', '<svg width="24" height="24" style="width:24px;height:24px"') : Icon('users','w-6 h-6')}</button>
              </div>`}
              <div class="flex-1 flex flex-col min-h-0 relative">
                <div id="lecture-stage-content" class="flex-1 flex flex-col min-h-0 w-full">${stageHTML}</div>
                <div id="lecture-reactions-float" class="absolute flex flex-col items-end gap-1 z-10" style="bottom:10px;right:10px;pointer-events:none;">${lectureReactionsFloatHTML()}</div>
                <div id="lecture-comments-float" class="absolute flex flex-col items-start gap-1 z-10" style="bottom:10px;left:10px;pointer-events:none;max-width:220px;">${lectureCommentsFloatHTML()}</div>
                <div id="lecture-preview-region" class="absolute inset-0 z-20" style="${lecturePreview ? '' : 'pointer-events:none;'}">${lecturePreview ? lecturePreviewHTML() : ''}</div>
                <div id="lecture-resources-panel-region" class="absolute inset-0" style="overflow:hidden;pointer-events:none;${isDesktopLecture ? 'display:none;' : ''}">${isDesktopLecture ? '' : lectureResourcesPanelHTML(resourceCount)}</div>
              </div>
              ${!isWhiteboard ? `<div id="lecture-controls-bar" class="cu-bar">${lectureControlsHTML()}</div>` : ''}
              <div id="lecture-sheets-region">${lectureSheetsRegionHTML(view)}</div>
            </div>`;
        }

        function lectureReactionsSheetHTML(){
          const reactionIcons = [
            { icon: 'clap', label: 'Clap', color: '#f59e0b' },
            { icon: 'thumbsUp', label: 'Like', color: '#2563eb' },
            { icon: 'heart', label: 'Love', color: '#dc2626' },
            { icon: 'laugh', label: 'Haha', color: '#f59e0b' },
            { icon: 'wow', label: 'Wow', color: '#7c3aed' },
            { icon: 'party', label: 'Celebrate', color: '#16a34a' },
          ];
          return `
            <div class="cu-bsheet">
              <div class="cu-bsheet-grab"></div>
              <div class="cu-emoji-row">
                ${reactionIcons.map(r => `<button onclick="sendLectureReaction('${r.icon}')" title="${escapeHtml(r.label)}" class="cu-emoji-btn">${cuEmoji(r.icon)}</button>`).join('')}
              </div>
            </div>`;
        }

        function lectureCommentSheetHTML(){
          // Fixed (not absolute) so its position is computed against the real viewport rather than
          // the lecture screen's inner wrapper
          return `
            <div id="lecture-comment-sheet" class="fixed z-30 flex items-center gap-2 rounded-full shadow-lg bg-white" style="bottom:calc(124px + env(safe-area-inset-bottom,0px));left:10px;right:10px;max-width:380px;margin:0 auto;padding:10px;transition:bottom 0.15s ease-out;">
              ${emojiButtonHTML('lecture-comment-input', 'w-8 h-8 rounded-full', 'background:rgba(10,37,64,0.06);color:'+NAVY+';')}
              <input id="lecture-comment-input" type="text" placeholder="Type a comment..." maxlength="200" class="flex-1 min-w-0 text-sm outline-none bg-transparent" onkeydown="if(event.key==='Enter'){event.preventDefault();sendLectureComment();}" onfocus="handleLectureCommentFocus()" onblur="handleLectureCommentBlur()">
              <button onclick="sendLectureComment()" title="Send" class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white" style="background:rgba(30,144,255,.72);">${Icon('send','w-4 h-4')}</button>
            </div>`;
        }

        let lectureCommentInputFocused = false;
        function syncLectureCommentKeyboardInset(){
          const sheet = document.getElementById('lecture-comment-sheet');
          if (!sheet) return;
          if (!lectureCommentInputFocused) { sheet.style.bottom = 'calc(124px + env(safe-area-inset-bottom,0px))'; return; }
          const vv = window.visualViewport;
          const keyboardInset = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
          sheet.style.bottom = (keyboardInset + 10) + 'px';
        }
        let lectureCommentInsetRAF = null;
        function scheduleLectureCommentKeyboardInsetSync(){
          if (lectureCommentInsetRAF !== null) return;
          lectureCommentInsetRAF = requestAnimationFrame(() => {
            lectureCommentInsetRAF = null;
            syncLectureCommentKeyboardInset();
          });
        }
        function handleLectureCommentFocus(){
          lectureCommentInputFocused = true;
          scheduleLectureCommentKeyboardInsetSync();
        }
        function handleLectureCommentBlur(){
          lectureCommentInputFocused = false;
          scheduleLectureCommentKeyboardInsetSync();
        }
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', scheduleLectureCommentKeyboardInsetSync);
          window.visualViewport.addEventListener('scroll', scheduleLectureCommentKeyboardInsetSync);
        }

        function openLecturePeopleSheet(){
          lectureReactionsSheetOpen = false;
          lectureCommentSheetOpen = false;
          lectureMoreSheetOpen = false;
          lecturePeopleSheetOpen = true;
          updateLectureSheetsRegion();
        }
        function lecturePeopleSheetHTML(){
          const iAmTeacher = lectureIsTeacher();
          const me = (typeof profileData !== 'undefined' && profileData) ? ((profileData.name || '').trim() || (profileData.username || '').trim() || 'You') : 'You';
          const peers = Object.keys(lecturePresence).map(id => lecturePresence[id]).sort((a, b) => (b.isTeacher ? 1 : 0) - (a.isTeacher ? 1 : 0));
          const row = (name, role, muted, hand, isMe) => `
            <div class="cu-prow">
              <span class="cu-prow-av">${escapeHtml(userInitials(name) || '?')}</span>
              <span class="cu-prow-tx"><b>${escapeHtml(name)}${isMe ? ' (you)' : ''}</b>${(role || hand) ? `<small>${role || 'Hand raised'}</small>` : ''}</span>
              <span class="cu-prow-st" style="font-size:12px;color:${muted ? '#9ca3af' : '#1e90ff'};">${muted ? 'Muted' : 'On'}</span>
            </div>`;
          const rows = [row(me, iAmTeacher ? 'Host' : '', !!liveLectureState.muted, !!liveLectureState.handRaised, true)]
            .concat(peers.map(p => row(p.name || 'Member', p.isTeacher ? 'Host' : (p.handRaised ? 'Hand raised' : ''), !!p.muted, !!p.handRaised)));
          return `
            <div class="cu-bsheet" style="max-height:72vh;display:flex;flex-direction:column;">
              <div class="cu-bsheet-grab"></div>
              <div class="cu-sheet-title">People (${rows.length})</div>
              <div class="cu-plist">${rows.join('')}</div>
              ${iAmTeacher && peers.length ? `<button onclick="closeLectureSheets();muteEveryoneInLecture()" class="cu-wide-out">${lectureEveryoneMuted ? 'Unmute all' : 'Mute all'}</button>` : ''}
            </div>`;
        }

        function lectureMoreSheetHTML(view){
          const isTeacher = lectureIsTeacher();
          const isSharingScreen = !!liveLectureState.screenSharing;
          const peerCount = Object.keys(lecturePresence).length + 1;
          const row = (onclick, icon, title, desc, active, red) => `
            <button onclick="${onclick}" class="cu-bsheet-row ${red ? 'red' : ''}">
              <span style="flex:1;min-width:0;">${title}${desc ? `<small>${desc}</small>` : ''}</span>
              ${active ? `<span class="cu-rowon">${IconBold('check','w-3.5 h-3.5')}</span>` : ''}
            </button>`;
          const tile = (onclick, icon, label) => `<button onclick="${onclick}" class="cu-tile2"><span>${label}</span></button>`;
          return `
            <div class="cu-bsheet cu-tools-sheet"><div class="cu-bsheet-grab"></div>
              <div class="cu-sheet-title">Class tools</div>
              <div class="cu-tilegrid cu-tilegrid4">
                ${tile("toggleLectureReactionsSheet()", 'laugh', 'Reactions')}
                ${tile("closeLectureSheets();openLectureAddPeople()", 'personPlus', 'Add people')}
                ${tile("closeLectureSheets();openMeetingChatPage()", 'commentText', 'Messages')}
                ${tile(`closeLectureSheets();shareLectureLink('${liveLectureState.classId}','${liveLectureState.lectureId}')`, 'link', 'Share link')}
              </div>
              ${isTeacher ? row('toggleLecturePresent()', 'monitor', view === 'slides' ? 'Stop presenting' : 'Present slides', 'PDF or PowerPoint. Students follow your slide', view === 'slides') : ''}
              ${isTeacher ? row('toggleLectureWhiteboard()', 'edit', 'Whiteboard', 'Draw for the class', view === 'whiteboard') : ''}
              ${isTeacher ? row('toggleLectureScreenShare()', 'monitor', 'Share screen', '', isSharingScreen) : ''}
              ${isTeacher ? row('toggleLectureRecording()', 'video', lectureRec.on ? 'Stop recording' : 'Record lecture', lectureRec.on ? 'Recording now. Saved when you end the class' : 'Saves your slides, board, screen or camera with audio', lectureRec.on, lectureRec.on) : ''}
              ${row('lectureAttachDocuments()', 'doc', 'Slides and resources', 'Share a PDF with the class', false)}
              ${isTeacher ? row("closeLectureSheets();muteEveryoneInLecture()", 'muteAll', lectureEveryoneMuted ? 'Unmute everyone' : 'Mute everyone', '', false) : ''}
            </div>`;
        }

        // ---- Lecture file attachments (docs/media sharing) ----
        function lectureAttachDocuments(){
          closeLectureSheets();
          const input = document.getElementById('lecture-doc-input');
          if (input) input.click();
        }

        function lectureAttachMedia(){
          closeLectureSheets();
          const input = document.getElementById('lecture-media-input');
          if (input) input.click();
        }

        function handleLectureDocAttach(event){
          const file = event.target.files[0];
          event.target.value = '';
          if (!file) return;
          shareFileIntoLecture(file, 'doc');
        }

        function handleLectureMediaAttach(event){
          const file = event.target.files[0];
          event.target.value = '';
          if (!file) return;
          const isVideo = file.type && file.type.startsWith('video/');
          shareFileIntoLecture(file, isVideo ? 'video' : 'photo');
        }

        function shareFileIntoLecture(file, kind){
          const id = 'la' + Date.now() + Math.random().toString(36).slice(2);
          const url = URL.createObjectURL(file);
          const attachment = { id, name: file.name, kind, file, url };
          lectureAttachments.push(attachment);
          rerenderLectureScreen();
          openLectureAttachment(id);

          const lectureId = liveLectureState.lectureId;
          uploadLectureFileToStorage(file, lectureId, id).then(remoteUrl => {
            if (!remoteUrl) return; 
            if (liveLectureState.lectureId !== lectureId) return; 
            broadcastLectureSignal({ type: 'attachment-add', id, name: file.name, kind, remoteUrl });
          });
        }

        function removeLectureAttachment(id){
          const a = lectureAttachments.find(x => x.id === id);
          if (a) {
            if (a.url) URL.revokeObjectURL(a.url);
            if (lecturePreview && lecturePreview.url === a.url) closeFilePreview();
          }
          lectureAttachments = lectureAttachments.filter(a => a.id !== id);
          rerenderLectureScreen();
          broadcastLectureSignal({ type: 'attachment-remove', id });
        }

        function openLectureAttachment(id){
          const a = lectureAttachments.find(x => x.id === id);
          if (!a) return;
          lectureResourcesPanelOpen = false;
          openFilePreview(a.name, a.url, a.file, a.kind === 'photo' ? 'image' : a.kind === 'video' ? 'video' : null);
          if (lectureIsTeacher()) broadcastLectureSignal({ type: 'attachment-open', id });
        }

        function getLectureResourceItems(){
          return [
            ...(whiteboardAttachment ? [{ id: '__wb', name: whiteboardAttachment.name, kind: 'doc', isWhiteboard: true }] : []),
            ...lectureAttachments,
          ];
        }

        // ---- Classroom resources panel (Class Pad) ----
        function classPadResourcesHTML(){
          const iconFor = kind => kind === 'doc' ? 'doc' : kind === 'video' ? 'video' : 'camera';
          const items = getLectureResourceItems();
          return `
            <div class="mt-5">
              <div class="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 flex-shrink-0">${Icon('doc','w-3.5 h-3.5')}</span>
                Resources${items.length ? ` (${items.length})` : ''}
              </div>
              ${items.length ? items.map(a => `
                <div class="flex items-center gap-2 bg-gray-50 rounded-2xl pl-2 pr-1 py-1.5 mb-2">
                  <button ${a.status && a.status !== 'ready' ? 'disabled' : ''} onclick="${a.isWhiteboard ? 'openWhiteboardAttachmentPreview()' : `openLectureAttachment('${a.id}')`}" title="Open ${escapeHtml(a.name)}" class="flex items-center gap-2 flex-1 min-w-0 text-left ${a.status && a.status !== 'ready' ? 'opacity-60' : ''}">
                    <span class="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-600 flex-shrink-0">${Icon(iconFor(a.kind),'w-4 h-4')}</span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-xs font-semibold text-gray-700 truncate">${escapeHtml(a.name)}</span>
                      ${a.status === 'loading' ? `<span class="block text-[10px] text-gray-400 truncate">Receiving\u2026</span>` : a.status === 'error' ? `<span class="block text-[10px] text-red-500 truncate">Failed to receive</span>` : ''}
                    </span>
                  </button>
                  <button onclick="${a.isWhiteboard ? 'wbRemoveAttachment()' : `removeLectureAttachment('${a.id}')`}" title="Remove" class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-gray-400">${Icon('close','w-3.5 h-3.5')}</button>
                </div>`).join('') : `<div class="text-gray-400 text-sm text-center py-6">Files shared in this session will show up here.</div>`}
            </div>`;
        }

        function classPadUploadedResourcesHTML(){
          return `
            <div class="mt-5">
              <div class="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 flex-shrink-0">${Icon('uploadOutline','w-3.5 h-3.5')}</span>
                Uploaded Resources${uploadedResources.length ? ` (${uploadedResources.length})` : ''}
              </div>
              ${uploadedResources.length ? uploadedResources.map(r => `
                <div class="flex items-center gap-2 bg-gray-50 rounded-2xl pl-2 pr-1 py-1.5 mb-2">
                  <button ${r.status === 'ready' ? `onclick="openUploadedResourcePreview('${r.id}')"` : 'disabled'} title="${escapeHtml(r.name)}" class="flex items-center gap-2 flex-1 min-w-0 text-left ${r.status === 'ready' ? '' : 'opacity-60'}">
                    <span class="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-600 flex-shrink-0">${Icon('file','w-4 h-4')}</span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-xs font-semibold text-gray-700 truncate">${escapeHtml(r.name)}</span>
                      <span class="block text-[10px] ${r.status === 'error' ? 'text-red-500' : 'text-gray-400'} truncate">${r.status === 'processing' ? 'Scanning\u2026' : r.status === 'error' ? (r.error || 'Failed to process') : 'Tap to view'}</span>
                    </span>
                  </button>
                </div>`).join('') : `<div class="text-gray-400 text-sm text-center py-6">Files you upload in Resources will show up here too.</div>`}
            </div>`;
        }

        function openUploadedResourcePreview(id){
          const r = uploadedResources.find(x => x.id === id);
          if (!r || r.status !== 'ready' || !r.file) return;
          lectureResourcesPanelOpen = false;
          openFilePreview(r.name, r.url, r.file);
        }

        function refreshClassPadUploadedResources(){
          ['desktop','lecture'].forEach(prefix => {
            const el = document.getElementById(`${prefix}-classpad-uploaded-list`);
            if (el) el.innerHTML = classPadUploadedResourcesHTML();
          });
        }

        function lectureResourcesPanelHTML(resourceCount){
          const open = lectureResourcesPanelOpen;
          return `
            ${open ? `<div onclick="toggleLectureResourcesPanel()" class="absolute inset-0 z-30" style="background:rgba(10,15,25,0.25);pointer-events:auto;"></div>` : ''}
            <div class="absolute top-0 right-0 bottom-0 z-40 bg-white shadow-lg flex flex-col transition-transform" style="width:min(80vw,300px);transform:translateX(${open ? '0' : '100%'});pointer-events:auto;">
              <div class="flex items-center justify-between px-4 py-3 flex-shrink-0 border-b border-gray-100">
                <div class="text-sm font-bold text-gray-800">Class Pad</div>
                <button onclick="toggleLectureResourcesPanel()" title="Close" class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-gray-600">${Icon('close','w-4 h-4')}</button>
              </div>
              <div class="flex-1 overflow-y-auto p-3">
                ${classPadBodyHTML('lecture')}
              </div>
            </div>`;
        }

        let lecturePreview = null; 

        // ---- File preview (PDF/PPTX) in lecture/resources ----
        function fileExt(name){ return (name.split('.').pop() || '').toLowerCase(); }

        async function openFilePreview(name, url, file, kindHint){
          const ext = fileExt(name);
          let kind = kindHint || 'other';
          if (!kindHint) {
            if (['png','jpg','jpeg','gif','webp','bmp','svg'].includes(ext)) kind = 'image';
            else if (['mp4','mov','webm','m4v'].includes(ext)) kind = 'video';
            else if (ext === 'pdf') kind = 'pdf';
            else if (ext === 'pptx') kind = 'pptx';
            else if (ext === 'docx') kind = 'docx';
            else if (ext === 'txt') kind = 'text';
          }
          const needsParsing = kind === 'pdf' || kind === 'pptx' || kind === 'docx' || kind === 'text';
          lecturePreview = { name, ext, kind, url, file, status: needsParsing ? 'loading' : 'ready' };
          renderLecturePreviewRegion();
          if (!needsParsing) return;
          try {
            if (kind === 'pdf') {
              const buf = await file.arrayBuffer();
              const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
              if (!lecturePreview || lecturePreview.url !== url) return;
              lecturePreview.pdfDoc = pdf; lecturePreview.pdfTotal = pdf.numPages; lecturePreview.pdfCurrent = 1; lecturePreview.status = 'ready';
              renderLecturePreviewRegion();
            } else if (kind === 'pptx') {
              const zip = await JSZip.loadAsync(file);
              const slideFiles = Object.keys(zip.files)
                .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
                .sort((a, b) => parseInt(a.match(/slide(\d+)\.xml/)[1]) - parseInt(b.match(/slide(\d+)\.xml/)[1]));
              if (!slideFiles.length) throw new Error('No slides found in this file.');
              const parser = new DOMParser();
              const slides = [];
              for (const n of slideFiles) {
                const xml = await zip.files[n].async('text');
                const doc = parser.parseFromString(xml, 'application/xml');
                const paragraphs = [...doc.getElementsByTagName('a:p')];
                const texts = paragraphs
                  .map(p => [...p.getElementsByTagName('a:t')].map(t => t.textContent).join(''))
                  .filter(t => t.trim());
                slides.push({ title: texts[0] || '(untitled slide)', bullets: texts.slice(1) });
              }
              if (!lecturePreview || lecturePreview.url !== url) return;
              lecturePreview.pptxSlides = slides; lecturePreview.pptxCurrent = 0; lecturePreview.status = 'ready';
              renderLecturePreviewRegion();
            } else if (kind === 'docx') {
              const buf = await file.arrayBuffer();
              const result = await mammoth.convertToHtml({ arrayBuffer: buf });
              if (!lecturePreview || lecturePreview.url !== url) return;
              lecturePreview.htmlContent = result.value || '<p>No readable content was found in this file.</p>';
              lecturePreview.status = 'ready';
              renderLecturePreviewRegion();
            } else if (kind === 'text') {
              const t = await file.text();
              if (!lecturePreview || lecturePreview.url !== url) return;
              lecturePreview.textContent = t;
              lecturePreview.status = 'ready';
              renderLecturePreviewRegion();
            }
          } catch (err) {
            if (!lecturePreview || lecturePreview.url !== url) return;
            lecturePreview.status = 'error';
            lecturePreview.error = (err && err.message) ? err.message : 'Could not open this file.';
            renderLecturePreviewRegion();
          }
        }

        function closeFilePreview(){
          lecturePreview = null;
          const el = document.getElementById('lecture-preview-region');
          if (el) { el.innerHTML = ''; el.style.pointerEvents = 'none'; }
        }

        function renderLecturePreviewRegion(){
          const el = document.getElementById('lecture-preview-region');
          if (!el) return;
          el.innerHTML = lecturePreviewHTML();
          el.style.pointerEvents = lecturePreview ? '' : 'none';
          if (lecturePreview && lecturePreview.kind === 'pdf' && lecturePreview.status === 'ready') renderPreviewPdfPage();
        }

        async function renderPreviewPdfPage(){
          if (!lecturePreview || lecturePreview.kind !== 'pdf' || !lecturePreview.pdfDoc) return;
          const canvas = document.getElementById('lecture-preview-pdf-canvas');
          if (!canvas) return;
          const page = await lecturePreview.pdfDoc.getPage(lecturePreview.pdfCurrent);
          const container = canvas.parentElement;
          const unscaled = page.getViewport({ scale: 1 });
          const scale = Math.max(0.1, Math.min(container.clientWidth / unscaled.width, container.clientHeight / unscaled.height)) || 1;
          const viewport = page.getViewport({ scale });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
          if (typeof docDark === 'function') docDark(canvas, page, viewport);
        }

        function previewPdfNav(dir){
          if (!lecturePreview || lecturePreview.kind !== 'pdf') return;
          const next = lecturePreview.pdfCurrent + dir;
          if (next < 1 || next > lecturePreview.pdfTotal) return;
          lecturePreview.pdfCurrent = next;
          renderLecturePreviewRegion();
        }

        function previewPptxNav(dir){
          if (!lecturePreview || lecturePreview.kind !== 'pptx') return;
          const next = lecturePreview.pptxCurrent + dir;
          if (next < 0 || next >= lecturePreview.pptxSlides.length) return;
          lecturePreview.pptxCurrent = next;
          renderLecturePreviewRegion();
        }

        function lecturePreviewHTML(){
          if (!lecturePreview) return '';
          const p = lecturePreview;
          const header = `
            <div class="flex items-center justify-between px-4 py-3 flex-shrink-0 border-b border-gray-100">
              <div class="min-w-0 flex-1" style="padding-right:0.75rem;">
                <div class="text-sm font-bold text-gray-800 truncate">${escapeHtml(p.name)}</div>
              </div>
              <button onclick="closeFilePreview()" title="Close" class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-gray-600">${Icon('close','w-4 h-4')}</button>
            </div>`;
          let body;
          if (p.status === 'loading') {
            body = `<div class="flex-1 flex items-center justify-center text-gray-400 text-sm">Opening…</div>`;
          } else if (p.status === 'error') {
            body = `
              <div class="flex-1 flex flex-col items-center justify-center text-center px-8" style="gap:0.5rem;">
                ${Icon('doc','w-9 h-9 text-gray-300')}
                <div class="text-sm text-gray-500">${escapeHtml(p.error || 'Could not open this file.')}</div>
              </div>`;
          } else if (p.kind === 'image') {
            body = `<div class="flex-1 flex items-center justify-center p-4 overflow-y-auto"><img alt="Image" src="${escapeHtml(p.url)}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:0.75rem;"></div>`;
          } else if (p.kind === 'video') {
            body = `<div class="flex-1 flex items-center justify-center p-4"><video src="${escapeHtml(p.url)}" controls autoplay style="max-width:100%;max-height:100%;border-radius:0.75rem;"></video></div>`;
          } else if (p.kind === 'pdf') {
            body = `
              <div class="flex-1 flex items-center justify-center overflow-hidden p-3" style="min-height:0;">
                <canvas id="lecture-preview-pdf-canvas" class="bg-white shadow" style="max-width:100%;max-height:100%;border-radius:0.5rem;"></canvas>
              </div>
              <div class="flex items-center justify-center gap-4 flex-shrink-0" style="padding-bottom:0.75rem;">
                <button onclick="previewPdfNav(-1)" title="Previous" class="w-9 h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">${IconBold('back','w-4 h-4')}</button>
                <div class="text-sm font-semibold text-gray-600">Page ${p.pdfCurrent} / ${p.pdfTotal}</div>
                <button onclick="previewPdfNav(1)" title="Next" class="w-9 h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">${Icon('arrowRight','w-4 h-4')}</button>
              </div>`;
          } else if (p.kind === 'pptx') {
            const slide = p.pptxSlides[p.pptxCurrent];
            body = `
              <div class="flex-1 flex items-center justify-center p-3" style="min-height:0;">
                <div class="w-full bg-white shadow p-6 flex flex-col overflow-y-auto border border-gray-100" style="aspect-ratio:16/9;border-radius:0.75rem;">
                  <div class="text-lg font-bold text-gray-800 mb-3">${escapeHtml(slide.title)}</div>
                  ${slide.bullets.length ? `<ul class="text-sm text-gray-600" style="list-style:disc;padding-left:1.25rem;">${slide.bullets.map(b => `<li style="margin-bottom:0.375rem;">${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
                </div>
              </div>
              <div class="flex items-center justify-center gap-4 flex-shrink-0" style="padding-bottom:0.75rem;">
                <button onclick="previewPptxNav(-1)" title="Previous" class="w-9 h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">${IconBold('back','w-4 h-4')}</button>
                <div class="text-sm font-semibold text-gray-600">Slide ${p.pptxCurrent + 1} / ${p.pptxSlides.length}</div>
                <button onclick="previewPptxNav(1)" title="Next" class="w-9 h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">${Icon('arrowRight','w-4 h-4')}</button>
              </div>`;
          } else if (p.kind === 'docx') {
            body = `<div class="flex-1 overflow-y-auto p-5"><div class="text-sm text-gray-700" style="line-height:1.6;">${p.htmlContent}</div></div>`;
          } else if (p.kind === 'text') {
            body = `<div class="flex-1 overflow-y-auto p-5"><div class="text-sm text-gray-700 font-sans" style="white-space:pre-wrap;">${escapeHtml(p.textContent)}</div></div>`;
          } else {
            body = `
              <div class="flex-1 flex flex-col items-center justify-center text-center px-8" style="gap:0.75rem;">
                ${Icon('doc','w-10 h-10 text-gray-300')}
                <div class="text-sm text-gray-500">Preview isn't available for this file type, but it can still be opened.</div>
                <a href="${escapeHtml(p.url)}" download="${escapeHtml(p.name)}" class="text-sm font-bold px-4 py-2 rounded-full text-white" style="background:${NAVY};">Download / Open</a>
              </div>`;
          }
          return `
            <div class="fixed inset-0 z-50 bg-white flex flex-col">
              ${header}
              ${body}
            </div>`;
        }

        // ---- Scheduling a future lecture ----
        let scheduleLectureCourseId = null;

        // Back arrow on Schedule Lecture returns to the class the teacher was in (same tab), not
        // the Classroom list
        function scheduleLectureBack(){
          if (scheduleLectureCourseId) { currentCourseId = scheduleLectureCourseId; scheduleLectureCourseId = null; openOverlay('courseDetail'); return; }
          closeOverlay();
        }

        function scheduleLectureHTML(){
          const cls = scheduleLectureCourseId ? courseVirtualClass(scheduleLectureCourseId) : null;
          return `
            ${overlayHeader('Let\'s schedule', '20px', 'scheduleLectureBack()', null, { right: true, pb: '20px', titleSize: 'text-xl' })}
            <div class="px-5 pb-5 flex-1 overflow-y-auto no-scrollbar">
              <div class="text-sm text-gray-500 mb-5">Set up an upcoming session for ${cls ? cls.name : 'your course'}; ${scheduleLectureCourseId ? 'students enrolled in this course will see it on the course page and can join when it\'s live.' : 'members will see it in the Stream and can join when it\'s live.'}</div>
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Session title</label>
              <input type="text" id="lecture-title-input" placeholder="e.g. Chapter 4: Market Structures" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm mb-4">
              <div class="grid grid-cols-2 gap-3 mb-6">
                <div>
                  <label class="text-xs font-semibold text-gray-500 mb-1 block">Date</label>
                  <input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="10" placeholder="DD/MM/YYYY" oninput="this.value=formatTypedDateDigits(this.value)" id="lecture-date-input" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm">
                  ${typedDateHintHTML()}
                </div>
                <div>
                  <label class="text-xs font-semibold text-gray-500 mb-1 block">Time</label>
                  <input type="time" id="lecture-time-input" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm">
                </div>
              </div>
            </div>
            <div class="flex-shrink-0 w-full" style="padding:0 1.25rem calc(env(safe-area-inset-bottom, 0px) + 16px);">
              <button onclick="submitScheduleLecture()" class="w-full font-semibold py-3 rounded-full text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Schedule Session</button>
            </div>`;
        }

        function submitScheduleLecture(){
          const cls = scheduleLectureCourseId ? courseVirtualClass(scheduleLectureCourseId) : null;
          if (!cls) return;
          const title = document.getElementById('lecture-title-input').value.trim();
          const dateTyped = document.getElementById('lecture-date-input').value;
          const time = document.getElementById('lecture-time-input').value;
          if (!title || !dateTyped || !time) { openAppAlertModal('Please fill in the title, date, and time.'); return; }
          const dateParsed = parseTypedDateDDMMYYYY(dateTyped);
          if (dateParsed.error || !dateParsed.iso) { openAppAlertModal(dateParsed.error || 'Please enter the session date as DD/MM/YYYY.'); return; }
          const date = dateParsed.iso;
          if (!cls.lectures) cls.lectures = [];
          const lecture = { id: 'lec-' + Date.now(), title, date, time, status: 'scheduled' };
          cls.lectures.push(lecture);
          queueSaveClassRemote(cls);
          ensureNotificationPermission();
          notifyClassOfScheduledLecture(cls, lecture);
          if (cls.virtualCourseId) { currentCourseId = cls.virtualCourseId; scheduleLectureCourseId = null; openOverlay('courseDetail'); }
        }

        // Scheduling a lecture used to only add it to the Stream silently
        async function notifyClassOfScheduledLecture(cls, lecture){
          const dateLabel = formatReminderDate(lecture.date);
          const timeLabel = formatTime12(lecture.time);
          const members = Array.isArray(cls.members) ? cls.members : [];
          const myId = await getCurrentUserId();
          const teacherName = (typeof profileData !== 'undefined' && profileData.name) || 'Your moderator';
          members.forEach(uid => {
            if (!uid || uid === myId) return;
            sendPushTo(uid, {
              title: `New session scheduled in ${cls.name}`,
              body: `${teacherName} scheduled "${lecture.title}" for ${dateLabel} at ${timeLabel}.`,
              tag: 'lecture-scheduled-' + lecture.id,
              data: { kind: 'lecture-scheduled', classId: cls.id, lectureId: lecture.id },
            });
          });
          pushInAppNotification('Session scheduled', `${lecture.title}, ${dateLabel} at ${timeLabel}. Members have been notified.`);
        }

        function classworkTypeLabel(type){
          if (type === 'quiz') return 'Quiz';
          if (type === 'question') return 'Question';
          if (type === 'material') return 'Material';
          if (type === 'poll') return 'Poll';
          return 'Assignment';
        }

        // ---- New quiz (classwork) builder ----


        // ---- Space quiz: import questions from a Word, PDF or text file (same reader as course quizzes) ----

        // ---- New poll builder ----

        // ---- Classwork detail (view/submit/grade) ----

        // ---- Assignment submission + grading ----

        // ---- Quiz classwork submission + remarks ----


        // ---- Space quiz: question bank, time limit ----


        // ---- Poll voting ----



        // ---- Class People tab (roster + co-teacher invites) ----

        // ---- An old space link (?joinClass=CODE). Spaces are gone: classes and groups are Collaborations now ----
        function openOldSpaceLink(){
          switchTab(3);
          if (typeof inboxFilterTab === 'function') inboxFilterTab('collaborations');
          if (typeof pushInAppNotification === 'function') pushInAppNotification('Spaces are now Collaborations', 'Ask for a collaboration link to join.');
        }
        function checkPendingClassLink(){
          let code = null;
          try { code = new URLSearchParams(window.location.search || '').get('joinClass'); } catch (e) {}
          if (!code) return;
          history.replaceState(null, '', window.location.pathname);
          openOldSpaceLink();
        }

        // ---- Shared course link (?course=ID): opens the course page once courses have loaded ----
        function checkPendingCourseLink(){
          let id = null;
          try { id = new URLSearchParams(window.location.search || '').get('course'); } catch (e) {}
          if (!id) return;
          history.replaceState(null, '', window.location.pathname);
          openCourseById(id);
        }
        function openCourseById(id){
          if (!id) return;
          let tries = 0;
          const t = setInterval(() => {
            tries++;
            const c = (typeof allCourses !== 'undefined') ? allCourses.find(x => String(x.id) === String(id)) : null;
            if (c) { clearInterval(t); openCourseDetail(c.id); }
            else if (tries > 40) { clearInterval(t); if (typeof openAppAlertModal === 'function') openAppAlertModal("This course isn't available anymore."); }
          }, 500);
        }

        // ---- Study timetable (weekly class schedule) ----
        // ---- Planner shared helpers (plain grey icons, call-card rows, bottom sheets) ----
        const PLANNER_DAY_ORDER = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
        let plannerTimetableDay = null;

        function plannerIcon(name, cls){
          return `<span class="stg-ico flex items-center justify-center flex-shrink-0">${Icon(name, cls || 'w-5 h-5')}</span>`;
        }

        function plannerDurationText(start, end){
          if (!start || !end) return '';
          const [sh, sm] = start.split(':').map(Number);
          const [eh, em] = end.split(':').map(Number);
          let mins = (eh * 60 + em) - (sh * 60 + sm);
          if (mins <= 0) return '';
          const h = Math.floor(mins / 60), m = mins % 60;
          return (h ? h + 'h' : '') + (h && m ? ' ' : '') + (m ? m + 'm' : '');
        }

        function plannerCountdownText(ms){
          if (ms <= 0) return 'Now';
          const mins = Math.round(ms / 60000);
          if (mins < 60) return mins + 'm';
          const hours = Math.floor(mins / 60);
          if (hours < 24) return hours + 'h' + (mins % 60 ? ' ' + (mins % 60) + 'm' : '');
          const days = Math.floor(hours / 24);
          if (days < 14) return days + 'd';
          return Math.floor(days / 7) + 'w';
        }

        function plannerSheetOpen(innerHtml){
          plannerSheetClose();
          const wrap = document.createElement('div');
          wrap.id = 'planner-sheet';
          wrap.style.cssText = 'position:fixed;inset:0;z-index:5000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.45);';
          wrap.onclick = function(e){ if (e.target === wrap) plannerSheetClose(); };
          wrap.innerHTML = `<div class="planner-sheet" style="width:100%;max-width:480px;max-height:92%;overflow-y:auto;background:#fff;border-radius:28px 28px 0 0;padding:20px 22px calc(env(safe-area-inset-bottom, 0px) + 24px);">
            <div style="width:40px;height:5px;border-radius:9px;background:#e5e7eb;margin:0 auto 14px;"></div>
            ${innerHtml}
          </div>`;
          document.body.appendChild(wrap);
        }
        function plannerSheetClose(){
          const el = document.getElementById('planner-sheet');
          if (el) el.remove();
        }

        // Chips that write into a hidden input (so the submit functions can keep reading .value)
        function plannerChipsHTML(inputId, options, selected){
          return `<input type="hidden" id="${inputId}" value="${selected}">
            <div style="display:flex;flex-wrap:wrap;gap:8px;">${options.map(o => {
              const on = String(o.value) === String(selected);
              return `<button type="button" data-chip-for="${inputId}" data-value="${o.value}" onclick="plannerPickChip('${inputId}','${o.value}',this)" class="planner-chip${on ? ' on' : ''}">${o.label}</button>`;
            }).join('')}</div>`;
        }
        function plannerPickChip(inputId, value, btn){
          const input = document.getElementById(inputId);
          if (input) input.value = value;
          document.querySelectorAll(`[data-chip-for="${inputId}"]`).forEach(el => el.classList.toggle('on', el === btn));
        }

        function plannerDateLabel(dateStr){
          const d = new Date(dateStr + 'T00:00:00');
          const now = new Date();
          const diff = Math.round((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
          if (diff === 0) return 'Today';
          if (diff === 1) return 'Tomorrow';
          return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
        }

        function openStudyTimetable(){
          openOverlay('studyTimetable');
          setTimeout(plannerScrollActiveDay, 30);
        }
        function plannerScrollActiveDay(){
          const el = document.querySelector('#overlay .planner-chip.on');
          if (el && el.parentElement) el.parentElement.scrollLeft = Math.max(0, el.offsetLeft - el.parentElement.clientWidth / 2 + el.offsetWidth / 2);
        }

        function plannerPickDay(day){
          plannerTimetableDay = day;
          const strip = document.querySelector('#overlay .planner-chip.on');
          const keep = strip && strip.parentElement ? strip.parentElement.scrollLeft : 0;
          openOverlay('studyTimetable');
          const fresh = document.querySelector('#overlay .planner-chip.on');
          if (fresh && fresh.parentElement) fresh.parentElement.scrollLeft = keep;
        }

        function studyTimetableHTML(){
          const today = WEEKDAYS[new Date().getDay()];
          if (!plannerTimetableDay || !PLANNER_DAY_ORDER.includes(plannerTimetableDay)) plannerTimetableDay = today;
          const day = plannerTimetableDay;
          const classes = classSchedule.filter(c => c.day === day).sort((a,b) => a.start.localeCompare(b.start));
          const pills = PLANNER_DAY_ORDER.map(d => {
            const n = classSchedule.filter(c => c.day === d).length;
            return `<button type="button" onclick="plannerPickDay('${d}')" class="planner-chip${d === day ? ' on' : ''}" style="flex-shrink:0;">${d.slice(0,3)}${n ? ` <span style="opacity:.7;">${n}</span>` : ''}</button>`;
          }).join('');
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Timetable', '20px', null, null, {})}
            <div class="px-5" style="padding-bottom:110px;">
              ${plannerSwitchHTML('timetable')}
              <div class="pill-bleed no-scrollbar" style="display:flex;gap:8px;overflow-x:auto;padding-top:10px;padding-bottom:6px;">${pills}</div>
              <div class="k stg-k" style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#9ca3af;text-transform:uppercase;margin:16px 4px 10px;">${day}${day === today ? ' (Today)' : ''}</div>
              ${classes.length === 0
                ? `<div class="stg-card" style="padding:26px 16px;text-align:center;"><div class="stg-title font-semibold" style="font-size:15px;">Free day</div><div class="stg-sub" style="font-size:12px;margin-top:3px;">No sessions on ${day}. Tap Add a class to set one.</div></div>`
                : classes.map(c => `
                  <div class="stg-card" style="display:flex;align-items:center;gap:12px;padding:13px 14px;margin-bottom:10px;">
                    <div style="width:72px;flex-shrink:0;">
                      <div class="stg-title" style="font-weight:800;font-size:14px;white-space:nowrap;">${formatTime12(c.start)}</div>
                      <div class="stg-sub" style="font-size:11px;margin-top:2px;white-space:nowrap;">to ${formatTime12(c.end)}</div>
                    </div>
                    <div style="width:3px;align-self:stretch;border-radius:9px;background:#1E90FF;flex-shrink:0;"></div>
                    <div class="flex-1 min-w-0">
                      <div class="stg-title font-semibold truncate" style="font-size:15px;">${escapeHtml(c.subject)}</div>
                      <div class="stg-sub truncate" style="font-size:12px;margin-top:2px;">${c.room ? escapeHtml(c.room) + ', ' : ''}${plannerDurationText(c.start, c.end) || ''}</div>
                    </div>
                    <button onclick="addClassToCalendar('${c.id}')" aria-label="Add to calendar" class="stg-ico flex-shrink-0">${Icon('calendar','w-4 h-4')}</button>
                    <button onclick="deleteClassEntry('${c.id}')" aria-label="Delete" class="stg-ico flex-shrink-0">${Icon('trash','w-4 h-4')}</button>
                  </div>`).join('')}
            </div>
            </div>
            <div class="flex-shrink-0 px-4 pt-3 border-t" style="padding-bottom:max(16px, env(safe-area-inset-bottom, 0px));">
              <button onclick="openAddClassSheet()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">+ Add a class</button>
            </div>`;
        }

        function plannerFieldStyle(){
          return 'width:100%;border:1.5px solid #e5e7eb;border-radius:18px;padding:12px 16px;font-size:16px;background:transparent;color:inherit;';
        }

        function openAddClassSheet(){
          const day = plannerTimetableDay || WEEKDAYS[new Date().getDay()];
          plannerSheetOpen(`
            <div class="font-display" style="font-size:24px;color:${ROYAL};">Add a class</div>
            <div class="k stg-k" style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#9ca3af;text-transform:uppercase;margin:14px 4px 8px;">Day</div>
            ${plannerChipsHTML('class-day-input', PLANNER_DAY_ORDER.map(d => ({value: d, label: d.slice(0,3)})), day)}
            <input type="text" id="class-subject-input" placeholder="Subject, e.g. Organic Chemistry" style="${plannerFieldStyle()}margin-top:14px;">
            <div style="display:flex;gap:10px;margin-top:10px;">
              <div style="flex:1;"><div class="stg-sub" style="font-size:12px;font-weight:700;margin:0 4px 4px;">Starts</div><input type="time" id="class-start-input" style="${plannerFieldStyle()}"></div>
              <div style="flex:1;"><div class="stg-sub" style="font-size:12px;font-weight:700;margin:0 4px 4px;">Ends</div><input type="time" id="class-end-input" style="${plannerFieldStyle()}"></div>
            </div>
            <input type="text" id="class-room-input" placeholder="Room or location (optional)" style="${plannerFieldStyle()}margin-top:10px;">
            <div class="k stg-k" style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#9ca3af;text-transform:uppercase;margin:16px 4px 8px;">Remind me</div>
            ${plannerChipsHTML('class-lead-input', [{value:0,label:'At the time'},{value:10,label:'10 min'},{value:15,label:'15 min'},{value:30,label:'30 min'},{value:60,label:'1 hour'}], 10)}
            <button type="button" onclick="submitClassSchedule()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="margin-top:20px;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Save class</button>
          `);
        }

        function submitClassSchedule(){
          const day = document.getElementById('class-day-input').value;
          const subject = document.getElementById('class-subject-input').value.trim();
          const start = document.getElementById('class-start-input').value;
          const end = document.getElementById('class-end-input').value;
          const room = document.getElementById('class-room-input').value.trim();
          const lead = parseInt(document.getElementById('class-lead-input').value, 10) || 0;
          if (!day || !subject || !start || !end) { openAppAlertModal('Please select a day, subject, start time, and end time.'); return; }
          classSchedule.push({ id: 'cls-' + Date.now(), day, subject, start, end, room, lead });
          ensureNotificationPermission();
          plannerSheetClose();
          plannerTimetableDay = day;
          openOverlay('studyTimetable');
          queueSaveUserState();
        }

        function deleteClassEntry(id){
          classSchedule = classSchedule.filter(c => c.id !== id);
          openOverlay('studyTimetable');
          queueSaveUserState();
        }


        // ---- Study reminders ----
        function reminderWhen(r){
          const [h, m] = (r.time || '00:00').split(':').map(Number);
          const d = new Date(r.date + 'T00:00:00');
          d.setHours(h || 0, m || 0, 0, 0);
          return d;
        }

        function studyRemindersHTML(){
          const now = new Date();
          const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
          const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 8);
          const sorted = [...studyReminders].sort((a,b) => reminderWhen(a) - reminderWhen(b));
          const groups = [
            ['Today', sorted.filter(r => { const w = reminderWhen(r); return w >= now && w < endOfToday; })],
            ['This week', sorted.filter(r => { const w = reminderWhen(r); return w >= endOfToday && w < endOfWeek; })],
            ['Later', sorted.filter(r => reminderWhen(r) >= endOfWeek)],
            ['Earlier', sorted.filter(r => reminderWhen(r) < now).reverse()]
          ].filter(g => g[1].length);
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Reminders', '20px', null, null, {})}
            <div class="px-5" style="padding-bottom:110px;">
              ${plannerSwitchHTML('reminders')}
              ${groups.length === 0
                ? `<div class="stg-card" style="padding:28px 16px;text-align:center;margin-top:8px;"><div class="stg-title font-semibold" style="font-size:15px;">No reminders yet</div><div class="stg-sub" style="font-size:12px;margin-top:3px;">Add an exam, deadline or study session and we'll prompt you as it gets close.</div></div>`
                : groups.map(([label, list]) => `
                  <div class="k stg-k" style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#9ca3af;text-transform:uppercase;margin:16px 4px 8px;">${label}</div>
                  ${list.map(r => reminderRow(r)).join('')}`).join('')}
            </div>
            </div>
            <div class="flex-shrink-0 px-4 pt-3 border-t" style="padding-bottom:max(16px, env(safe-area-inset-bottom, 0px));">
              <button onclick="openNewReminderSheet()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">+ New reminder</button>
            </div>`;
        }

        function reminderRow(r){
          const ms = reminderWhen(r) - new Date();
          const past = ms < 0;
          const soon = !past && ms < 24 * 3600000;
          return `
            <div class="call-min-card rounded-2xl overflow-hidden bg-white" style="margin-bottom:10px;${past ? 'opacity:.6;' : ''}">
              <div class="flex items-center gap-3 px-4 py-3 select-none">
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-gray-900 truncate font-display">${escapeHtml(r.title)}</div>
                  <div class="text-xs text-gray-500 truncate">${escapeHtml(r.type)} &middot; ${plannerDateLabel(r.date)}, ${formatTime12(r.time)}</div>
                </div>
                <span class="text-xs font-bold flex-shrink-0" style="color:${soon ? '#dc2626' : '#1e90ff'};white-space:nowrap;text-align:right;line-height:1.35;">${past ? 'Past' : `<span style="display:block;">Due in</span><span style="display:block;">${plannerCountdownText(ms)}</span>`}</span>
                <button onclick="addReminderToCalendar('${r.id}')" aria-label="Add to calendar" class="stg-ico flex-shrink-0">${Icon('calendar','w-4 h-4')}</button>
                <button onclick="deleteReminder('${r.id}')" aria-label="Delete" class="stg-ico flex-shrink-0">${Icon('trash','w-4 h-4')}</button>
              </div>
            </div>`;
        }

        // Timetable / Reminders switch shown at the top of both pages (same bar as My Spaces / Courses)
        function plannerSwitchHTML(active){
          return `<div class="seg-bar" style="margin:4px 0 6px;">
            <button class="seg-btn${active === 'timetable' ? ' on' : ''}" onclick="${active === 'timetable' ? '' : 'openStudyTimetable()'}">Timetable</button>
            <button class="seg-btn${active === 'reminders' ? ' on' : ''}" onclick="${active === 'reminders' ? '' : "openOverlay('studyReminders')"}">Reminders</button>
          </div>`;
        }

        function openNewReminderSheet(){
          plannerSheetOpen(`
            <div class="font-display" style="font-size:24px;color:${ROYAL};">New reminder</div>
            <div style="margin-top:14px;">${plannerChipsHTML('reminder-type-input', [{value:'Exam',label:'Exam'},{value:'Deadline',label:'Deadline'},{value:'Study Session',label:'Study session'}], 'Exam')}</div>
            <input type="text" id="reminder-event-input" placeholder="e.g. Chemistry Mid-sem" style="${plannerFieldStyle()}margin-top:14px;">
            <div style="display:flex;gap:10px;margin-top:10px;">
              <div style="flex:1;min-width:0;">
                <input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="10" placeholder="DD/MM/YYYY" oninput="this.value=formatTypedDateDigits(this.value)" id="reminder-date-input" style="${plannerFieldStyle()}">
              </div>
              <div style="flex:1;min-width:0;"><input type="time" id="reminder-time-input" style="${plannerFieldStyle()}"></div>
            </div>
            <div class="k stg-k" style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#9ca3af;text-transform:uppercase;margin:16px 4px 8px;">Remind me</div>
            ${plannerChipsHTML('reminder-lead-input', [{value:0,label:'At the time'},{value:15,label:'15 min'},{value:60,label:'1 hour'},{value:180,label:'3 hours'},{value:1440,label:'1 day'}], 60)}
            <button type="button" onclick="submitReminder()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="margin-top:20px;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">Save reminder</button>
          `);
        }

        function submitReminder(){
          const title = document.getElementById('reminder-event-input').value.trim();
          const type = document.getElementById('reminder-type-input').value;
          const dateTyped = document.getElementById('reminder-date-input').value;
          const time = document.getElementById('reminder-time-input').value;
          const lead = parseInt(document.getElementById('reminder-lead-input').value, 10) || 0;
          if (!title || !dateTyped || !time) { openAppAlertModal('Please fill in the event, date, and time.'); return; }
          const dateParsed = parseTypedDateDDMMYYYY(dateTyped);
          if (dateParsed.error || !dateParsed.iso) { openAppAlertModal(dateParsed.error || 'Please enter the date as DD/MM/YYYY.'); return; }
          const date = dateParsed.iso;
          studyReminders.push({ id: 'rem-' + Date.now(), title, type, date, time, lead });
          ensureNotificationPermission();
          plannerSheetClose();
          openOverlay('studyReminders');
          queueSaveUserState();
        }

        function deleteReminder(id){
          studyReminders = studyReminders.filter(r => r.id !== id);
          openOverlay('studyReminders');
          queueSaveUserState();
        }

        function formatReminderDate(dateStr){
          const d = new Date(dateStr + 'T00:00:00');
          return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        }

        function formatTime12(t){
          if (!t) return '';
          const [h, m] = t.split(':').map(Number);
          const period = h >= 12 ? 'PM' : 'AM';
          const h12 = ((h + 11) % 12) + 1;
          return h12 + ':' + String(m).padStart(2, '0') + ' ' + period;
        }

        // ---- Local push notifications for planner/classroom events ----
        function ensureNotificationPermission(){
          if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
          }
        }

        // A real notification: shows the banner AND lands in the bell list (red badge + ring)
        function pushBellNotification(title, body, extra){
          let shown = false;
          try {
            if (typeof addNotif === 'function') {
              const before = notifData.length;
              addNotif(Object.assign({ type: 'info', icon: 'bell', name: title, message: body }, extra || {}));
              shown = notifData.length > before;   // addNotif already pops the tappable banner
            }
          } catch (e) {}
          if (!shown) pushInAppNotification(title, body);
        }

        // Tap-to-grant: re-asks the browser for camera/mic. If the browser has blocked it for good,
        // tells the person exactly where to switch it back on.
        async function grantCameraMicAccess(scope){
          const isLecture = scope === 'lecture';
          const howTo = 'Tap the lock icon next to the address bar, open Permissions, allow Camera and Microphone, then tap here again.';
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            pushInAppNotification('Not supported', 'This browser cannot use the camera or mic.');
            return;
          }
          let stream = null, camMissing = false;
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: isLecture ? { facingMode: 'user' } : true, audio: true });
          } catch (e) {
            try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); camMissing = true; } catch (e2) { stream = null; }
          }
          if (!stream) {
            let state = '';
            try { state = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) {}
            pushInAppNotification('Access still blocked', state === 'denied' ? howTo : 'Allow camera and mic when your browser asks.');
            return;
          }
          if (isLecture) {
            if (!liveLectureState || !liveLectureState.connected) { stream.getTracks().forEach(t => t.stop()); return; }
            stopLectureLocalStream();
            lectureLocalStream = stream;
            liveLectureState.mediaError = null;
            if (camMissing) liveLectureState.camOff = true;
            applyLectureTrackStates();
            attachLocalTracksToLecturePeers();
            try { updateLecturePresenceTrack(); } catch (e) {}
            rerenderLectureScreen();
          } else {
            if (!callState || !callState.convoId) { stream.getTracks().forEach(t => t.stop()); return; }
            try { stopCallLocalStream(); } catch (e) {}
            callLocalStream = stream;
            callState.mediaError = null;
            if (camMissing) callState.camOff = true;
            applyCallTrackStates();
            Object.values(callPeers).forEach(entry => {
              if (!entry || !entry.pc) return;
              const already = entry.pc.getSenders().map(x => x.track);
              stream.getTracks().forEach(t => { if (!already.includes(t)) { try { entry.pc.addTrack(t, stream); } catch (e) {} } });
            });
            const scr = document.getElementById('call-screen');
            if (scr) scr.outerHTML = callHTML();
            attachCallLocalVideo();
          }
        }

        function pushInAppNotification(title, body){
          const el = document.createElement('div');
          el.className = 'fixed left-1/2 -translate-x-1/2 z-50 bg-white rounded-2xl shadow-lg px-3 py-2 flex items-start gap-3';
          if (typeof shortToast === 'function') { title = shortToast(title, 90); body = shortToast(body, 220); }
          // Tapping something repeatedly must not pile up the same notice: if it is already showing, leave it be
          const toastKey = (title || '') + '|' + (body || '');
          if (Array.from(document.querySelectorAll('.app-toast')).some(o => o.isConnected && o.dataset.toastKey === toastKey)) return;
          el.dataset.toastKey = toastKey;
          el.dataset.deskToast = '1'; el.dataset.tTitle = title || ''; el.dataset.tBody = body || ''; el.dataset.tDur = '7';
          el.style.cssText = 'top:calc(env(safe-area-inset-top, 12px) + 12px); width:max-content; min-width:min(220px, calc(100% - 32px)); max-width:min(480px, calc(100% - 32px)); box-shadow:0 10px 30px rgba(0,0,0,.18);';
          el.innerHTML = `
            <div class="min-w-0 flex-1" style="text-align:left;">
              <div class="text-sm text-[${NAVY}] truncate" style="text-align:left;font-family:'Gendy','Montserrat',sans-serif;font-weight:400;">${escapeHtml(title)}</div>
              <div class="text-xs text-gray-500 break-words" style="text-align:left;overflow-wrap:break-word;">${escapeHtml(body)}</div>
            </div>
            <span class="toast-x" role="button" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></span>`;
          el.style.cursor = 'pointer';
          el.addEventListener('click', () => el.remove());   // tap anywhere on the notice to close it
          document.body.appendChild(el);
          if (typeof placeToastInContent === 'function') placeToastInContent(el);
          enableSwipeDismiss(el, () => el.remove(), 'translateX(-50%)');
          setTimeout(() => el.remove(), 7000);
        }

        function fireStudyNotification(title, body){
          // "Reminders and updates" switched off in Settings: no pop-up, push or sound
          if (typeof notifPrefAllows === 'function' && !notifPrefAllows('reminders')) return;
          getCurrentUserId().then(myId => {
            if (myId) sendPushTo(myId, { title, body, tag: 'study-reminder' });
          });
          if ('Notification' in window && Notification.permission === 'granted') {
            try { new Notification(title, { body }); addNotif({ type: 'info', icon: 'bell', name: title, message: body }); return; } catch (e) {  }
          }
          pushBellNotification(title, body);
        }

        function checkStudyPlannerNotifications(){
          const now = new Date();
          classSchedule.forEach(c => {
            const dayIdx = WEEKDAYS.indexOf(c.day);
            if (dayIdx !== now.getDay()) return;
            const [h, m] = c.start.split(':').map(Number);
            const classTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
            const diffMin = (classTime - now) / 60000;
            const dateTag = now.toDateString();
            const lead = (typeof c.lead === 'number') ? c.lead : 10;
            if (lead > 0) {
              const leadKey = 'cls-lead-' + c.id + '-' + dateTag;
              if (diffMin <= lead && diffMin > lead - 1.5 && !notifiedKeys.has(leadKey)) {
                notifiedKeys.add(leadKey);
                fireStudyNotification('Upcoming session', c.subject + ' starts at ' + formatTime12(c.start) + (c.room ? ', ' + c.room : ''));
              }
            }
            const nowKey = 'cls-now-' + c.id + '-' + dateTag;
            if (diffMin <= 0 && diffMin > -1.5 && !notifiedKeys.has(nowKey)) {
              notifiedKeys.add(nowKey);
              fireStudyNotification('Session starting now', c.subject + ' is starting now' + (c.room ? ', ' + c.room : ''));
            }
          });
          studyReminders.forEach(r => {
            const [y, mo, da] = r.date.split('-').map(Number);
            const [h, m] = r.time.split(':').map(Number);
            const remTime = new Date(y, mo - 1, da, h, m, 0, 0);
            const diffMin = (remTime - now) / 60000;
            const lead = (typeof r.lead === 'number') ? r.lead : 60;
            if (lead > 0) {
              const leadKey = 'rem-lead-' + r.id;
              if (diffMin <= lead && diffMin > lead - 1.5 && !notifiedKeys.has(leadKey)) {
                notifiedKeys.add(leadKey);
                fireStudyNotification(r.type + ' reminder', r.title + ', due ' + formatTime12(r.time));
              }
            }
            const nowKey = 'rem-now-' + r.id;
            if (diffMin <= 0 && diffMin > -1.5 && !notifiedKeys.has(nowKey)) {
              notifiedKeys.add(nowKey);
              fireStudyNotification(r.type + ' due now', r.title + ' is due now.');
            }
          });
        }
        setInterval(checkStudyPlannerNotifications, 30000);

        function checkClassroomNotifications(){
          const now = new Date();
          lectureAllClasses().forEach(cls => {
            (cls.lectures || []).forEach(l => {
              if (l.status !== 'scheduled' || !l.date || !l.time) return;
              const [y, mo, da] = l.date.split('-').map(Number);
              const [h, m] = l.time.split(':').map(Number);
              const lecTime = new Date(y, mo - 1, da, h, m, 0, 0);
              const diffMin = (lecTime - now) / 60000;
              const key = 'lec-' + l.id;
              if (diffMin <= 10 && diffMin > 8.5 && !notifiedKeys.has(key)) {
                notifiedKeys.add(key);
                fireStudyNotification('Upcoming session', l.title + ' starts at ' + formatTime12(l.time) + ', ' + cls.name);
              }
            });
            (cls.classwork || []).forEach(w => {
              if (!w.dueRaw) return;
              const [y, mo, da] = w.dueRaw.split('-').map(Number);
              const dueDate = new Date(y, mo - 1, da, 0, 0, 0, 0);
              const key = 'work-' + w.id;
              if (dueDate.toDateString() === now.toDateString() && !notifiedKeys.has(key)) {
                notifiedKeys.add(key);
                fireStudyNotification(classworkTypeLabel(w.type) + ' due today', w.title + ' in ' + cls.name + ' is due today.');
              }
            });
          });
        }
        setInterval(checkClassroomNotifications, 30000);

        // ---- Export class/reminder to device calendar (.ics) ----
        function downloadICS(title, start, end){
          const pad = n => String(n).padStart(2, '0');
          const fmt = d => d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z';
          const ics = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
            'UID:' + Date.now() + '@stitch-study-planner',
            'DTSTAMP:' + fmt(new Date()),
            'DTSTART:' + fmt(start),
            'DTEND:' + fmt(end),
            'SUMMARY:' + title,
            'END:VEVENT', 'END:VCALENDAR'
          ].join('\r\n');
          const blob = new Blob([ics], { type: 'text/calendar' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = title.replace(/[^a-z0-9]+/gi, '_') + '.ics';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          pushInAppNotification('Added to calendar', title + ': open the downloaded file to add it to your calendar app.');
        }

        function addClassToCalendar(id){
          const c = classSchedule.find(x => x.id === id);
          if (!c) return;
          const dayIdx = WEEKDAYS.indexOf(c.day);
          const now = new Date();
          const [sh, sm] = c.start.split(':').map(Number);
          const [eh, em] = c.end.split(':').map(Number);
          let diffDays = (dayIdx - now.getDay() + 7) % 7;
          const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, sh, sm, 0, 0);
          if (start < now) start.setDate(start.getDate() + 7);
          const end = new Date(start.getFullYear(), start.getMonth(), start.getDate(), eh, em, 0, 0);
          downloadICS(c.subject + (c.room ? ' (' + c.room + ')' : ''), start, end);
        }

        function addReminderToCalendar(id){
          const r = studyReminders.find(x => x.id === id);
          if (!r) return;
          const [y, mo, da] = r.date.split('-').map(Number);
          const [h, m] = r.time.split(':').map(Number);
          const start = new Date(y, mo - 1, da, h, m, 0, 0);
          const end = new Date(start.getTime() + 60 * 60000);
          downloadICS(r.type + ': ' + r.title, start, end);
        }
