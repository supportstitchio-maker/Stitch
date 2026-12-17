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
                <div class="relative overflow-hidden flex-shrink-0" style="width:9.5rem;height:9.5rem;max-width:100%;border-radius:1rem;background:${NAVY};">
                  <video src="${f.previewUrl}" muted playsinline preload="metadata" class="absolute inset-0 w-full h-full object-cover block"></video>
                </div>`).join('')}</div>` : ''}
            </div>` : '';
          const files = fileAttachments.length ? `
            <div class="flex flex-col gap-1.5 rounded-2xl px-2.5 py-2" style="background:${NAVY};">
              ${fileAttachments.map(f => `
                <div class="flex items-center gap-2.5 bg-white/15 rounded-xl px-2.5 py-1.5">
                  <div class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white" style="background:${ROYAL};">${Icon(aiFileIcon(f.type),'w-4 h-4')}</div><span class="text-xs text-white truncate">${escapeHtml(f.name)}</span>
                </div>`).join('')}
            </div>` : '';
          const voiceBadge = voice ? `<span class="inline-flex items-center justify-center mr-1.5 align-middle" style="opacity:0.5;">${Icon('mic','w-3.5 h-3.5 inline')}</span>` : '';
          const textBubble = text ? `
            <div class="px-4 py-3 text-[15px] text-gray-800 leading-relaxed" style="background:rgba(30,144,255,0.14); white-space:pre-wrap; border-radius:20px 20px 0 20px;">${voiceBadge}${escapeHtml(text)}</div>` : '';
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
            const window = (typeof aiPromptLimitWindowHit === 'function') ? aiPromptLimitWindowHit() : 'daily';
            const windowMsg = window === 'monthly'
              ? `You've used all your Stittch tokens for this month. They reset on the 1st.`
              : window === 'weekly'
              ? `You've used all your Stittch tokens for this week. They reset next week.`
              : `You've used all your daily Stittch tokens for today. They reset tomorrow.`;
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
            <div id="ai-voice-bar" class="flex items-center gap-2 rounded-3xl px-2 py-1.5" style="background:#ffffff;border:1.5px solid rgba(10,37,64,0.10);box-shadow:0 8px 24px rgba(10,37,64,0.10);">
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
              'You do not recommend or rank specific jobs, internships, scholarships, or other posted opportunities, and you do not tell a student which listing is their best match. That matching is handled by a separate, dedicated feature (Match with CV, under Explore/Career Space) that actually screens every posted listing against their resume. If a student asks you to recommend, find, or match them with opportunities, or to review their resume for that purpose, tell them briefly and warmly to use Match with CV in Explore for that, rather than attempting it yourself. You can still discuss general career/resume advice (how to phrase a bullet point, what a cover letter should cover, interview prep, etc.) since that is not the same as matching them to specific listings.' +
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
        function courseCreateStepError(step){
          const d = newCourseDraft;
          if (step === 1) {
            if (d.welcomeVideo && d.welcomeVideo.uploading) return 'Your welcome video is still uploading. Please wait a moment.';
            if (!d.welcomeVideo || !d.welcomeVideo.url) { window.__courseWelcomeErr = true; return 'Please add a welcome video to continue. Students see it first.'; }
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
        function courseWelcomeVideoBlockHTML(c){
          const wv = c && c.welcomeVideo;
          if (!wv || !wv.url) return '';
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
        function clearCourseCover(){ newCourseDraft.photo = null; rerenderNewCourseOverlay(); }

        function handleCoursePhotoSelected(e){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(ev){
            const done = function(u){ newCourseDraft.photo = u; window.__courseCoverErr = false; rerenderNewCourseOverlay(); };
            if (typeof compressImageDataUrl === 'function') compressImageDataUrl(ev.target.result, 1280, 0.82).then(done).catch(function(){ done(ev.target.result); });
            else done(ev.target.result);
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }

        function setClassroomAreaTab(tab){
          if (tab === classroomAreaTab) return;
          classroomAreaTabSlideDir = tab === 'courses' ? 'left' : 'right';
          classroomAreaTab = tab;
          courseCardMenuOpenId = null;
          renderStudy();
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
        let courseSearchQuery = '';
        let courseFilter = 'all';   // all | mine | live | free | paid
        const COURSE_FALLBACK_GRADS = [
          'linear-gradient(135deg,#1e90ff,#4169e1)', 'linear-gradient(135deg,#10b981,#0e7490)',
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
          const NAVYD = '#0b1f4d';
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
          const lw0 = await courseCertLoadImg('assets/stitch-logo-wordmark.png');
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
          x.fillStyle = NAVYD; x.font = '700 26px Montserrat, sans-serif'; x.fillText('Festus Nkrumah', sX, sy + 38);
          x.fillStyle = '#6b7280'; x.font = '400 20px Montserrat, sans-serif'; x.fillText('Chief Executive Officer', sX, sy + 68);
          x.fillStyle = NAVYD; x.font = '700 26px Montserrat, sans-serif';
          x.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), dX, sy - 14);
          x.fillStyle = '#6b7280'; x.font = '400 20px Montserrat, sans-serif'; x.fillText('Date of completion', dX, sy + 38);
          if (lw0) { const lh = 52, lw = lw0.width * lh / lw0.height; x.drawImage(lw0, CX - lw / 2, H - 150, lw, lh); }
          x.fillStyle = '#9ca3af'; x.font = '400 17px Montserrat, sans-serif';
          x.fillText('Certificate no. ' + String(c.id).slice(-6).toUpperCase() + '-' + name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(), CX, H - 62);
          return cv;
        }
        async function openCourseCertificate(courseId){
          const c = allCourses.find(x => x.id === courseId); if (!c) return;
          const cv = await buildCourseCertificate(c);
          const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
          const url = URL.createObjectURL(blob);
          const fname = 'Stittch-certificate-' + (c.title || 'course').replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40) + '.png';
          window.__certBlob = { blob, fname };
          let m = document.getElementById('cert-modal'); if (m) m.remove();
          m = document.createElement('div'); m.id = 'cert-modal';
          m.style.cssText = 'position:fixed;inset:0;z-index:100;background:rgba(15,23,42,.72);display:flex;align-items:center;justify-content:center;padding:16px;';
          m.innerHTML = `<div style="background:#fff;border-radius:28px;padding:16px;width:100%;max-width:640px;max-height:100%;overflow:auto;">
              <img src="${url}" style="width:100%;border-radius:14px;border:1px solid #e5e7eb;display:block;" alt="Certificate">
              <div style="display:flex;gap:8px;margin-top:14px;">
                <button onclick="downloadCourseCertificate()" class="flex-1 rounded-full font-bold text-sm text-white" style="padding:13px 0;background:linear-gradient(135deg,${NAVY},${ROYAL});">Download</button>
                <button onclick="shareCourseCertificate()" class="flex-1 rounded-full font-bold text-sm" style="padding:13px 0;background:#f3f4f6;color:#374151;">Share</button>
                <button onclick="document.getElementById('cert-modal').remove()" class="rounded-full font-bold text-sm" style="padding:13px 18px;background:#f3f4f6;color:#374151;">Close</button>
              </div></div>`;
          m.addEventListener('click', e => { if (e.target === m) m.remove(); });
          document.body.appendChild(m);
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
        function courseMatchesFilters(c){
          const q = courseSearchQuery.trim().toLowerCase();
          if (q && !(`${c.title || ''} ${stitchOrgName(c.org)} ${c.description || ''}`.toLowerCase().includes(q))) return false;
          if (courseFilter === 'mine') return enrolledCourseIds.includes(c.id);
          if (courseFilter === 'teach') return canManageCourse(c);
          return true;
        }
        function courseBadgesHTML(c, enrolled){
          const t = 'class="text-[10px] font-bold uppercase" style="color:#fff;letter-spacing:.04em;text-shadow:0 1px 5px rgba(0,0,0,.55);"';
          return `${c.deliveryType === 'live' ? `<span ${t}>Live</span>` : ''}${enrolled ? `<span ${t}>Enrolled</span>` : ''}`;
        }
        function courseAdminTrashHTML(c){
          return canManageCourse(c) ? `<button onclick="event.stopPropagation(); deleteCourse('${c.id}')" title="Delete course" class="absolute w-7 h-7 rounded-full flex items-center justify-center" style="top:8px;right:8px;background:transparent;color:#fff;filter:drop-shadow(0 1px 4px rgba(0,0,0,.55));z-index:2;">${Icon('trash','w-4 h-4')}</button>` : '';
        }

        // Workspace course card: big colour card, title + teacher/lesson line, badge, progress bar.
        // The cover (a picked illustration or an uploaded picture) fills the card behind the text.
        function courseFeaturedCardHTML(c){ return courseCardHTML(c, 'Featured'); }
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
          quiz: '<circle cx="12" cy="12" r="9.5"/><path d="M9.1 9.2a3 3 0 0 1 5.8 1c0 2-2.9 2.6-2.9 4.3M12 17.5h.01"/>',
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
        const CX_WAVE = '<svg class="wave" viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true"><path d="M0 130C60 80 130 70 210 105S320 100 350 70V220H0Z" fill="rgba(255,255,255,.11)"/><path d="M0 165C80 125 150 135 230 155S330 145 350 125V220H0Z" fill="rgba(255,255,255,.10)"/></svg>';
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
          const meta = [courseItemTypeLabel(it.type), it.duration].filter(Boolean).map(escapeHtml).join(' · ');
          const st = opts.locked ? cxIcon('lock', 17)
            : opts.edit ? cxIcon('pencil', 17)
            : isDone ? `<span class="cx-done">${cxIcon('check', 15, 2.8)}</span>`
            : opts.cur ? cxIcon('play', 16)
            : (opts.plain ? '' : '<span class="cx-ring"></span>');
          const click = opts.onclick || (opts.locked ? '' : `openCourseItemDetail('${c.id}','${it.id}')`);
          const thumb = (it.mediaUrl && it.mediaType === 'image') ? `<div class="cx-chip"><img src="${escapeHtml(it.mediaUrl)}" alt=""></div>` : `<div class="cx-chip">${cxIcon(cxItemIcon(it.type), 18)}</div>`;
          return `<button ${click ? `onclick="${click}"` : 'disabled'} class="cx-lrow cx-t-${opts.cur ? 'blue' : cxItemTint(it.type)}${opts.cur ? ' cur' : ''}">${thumb}<span class="grow"><b>${escapeHtml(it.title || 'Untitled')}</b><small>${opts.cur ? 'Up next · ' : ''}${meta}</small></span><span class="st">${st}</span></button>`;
        }

        // Cover themes used when a course has no picture or theme of its own (brand blues only)
        const CX_COVER_FALLBACKS = ['linear-gradient(135deg,#1E90FF,#4169E1)', 'linear-gradient(135deg,#0A2540,#2f4fb0 60%,#1E90FF)', 'linear-gradient(135deg,#2f4fb0,#0f6fd1)', 'linear-gradient(135deg,#0f6fd1,#4fa4ff)'];
        function courseCardHTML(c, tag){
          const enrolled = enrolledCourseIds.includes(c.id);
          const mgr = canManageCourse(c);
          const total = courseTotalItems(c);
          const users = c.enrolledUsers || [];
          let barPct = null;
          if (enrolled) barPct = coursePctOf(c);
          else if (mgr && users.length) barPct = Math.round(users.reduce((n, u) => n + (Number(u.progress) || 0), 0) / users.length);
          const badge = mgr ? 'Teaching' : (enrolled ? 'Enrolled' : coursePriceLabel(c));
          const meta = [
            total ? `${total} lesson${total === 1 ? '' : 's'}` : 'No lessons yet',
            c.deliveryType === 'live' ? 'Live now' : '',
            (mgr ? `${users.length || c.enrolledCount || 0} learners` : ''),
          ].filter(Boolean).join(' · ');
          const cover = courseCoverOf(c);
          const enrolledN = c.enrolledCount || users.length || 0;
          const meta2 = [total ? `${total} lesson${total === 1 ? '' : 's'}` : 'No lessons yet', c.deliveryType === 'live' ? 'Live' : '', enrolledN ? `${enrolledN.toLocaleString()} enrolled` : ''].filter(Boolean).join(' \u00b7 ');
          return `
            <div onclick="openCourseDetail('${c.id}')" class="cx-card2">
              <div class="cv cx-t-${cxCoverTint(c)}" style="background:var(--tg);">
                ${cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy">` : CX_WAVE}
                <span class="pr">${escapeHtml(badge)}</span>
              </div>
              <div class="bd">
                <b>${escapeHtml(c.title)}</b>
                <small>${escapeHtml(stitchOrgName(c.org))}</small>
                <small>${escapeHtml(meta2)}</small>
                ${barPct !== null ? `<div class="cx-bar"><i style="width:${barPct}%"></i></div>` : ''}
              </div>
            </div>`;
        }

        function courseContinueCardHTML(c){
          const pct = coursePctOf(c);
          const total = courseTotalItems(c);
          const done = courseCompletedItems(c);
          const next = courseNextItem(c);
          const lessonNo = Math.min(total, done + 1);
          const go = next ? `openCourseItemDetail('${c.id}','${next.id}')` : `openCourseDetail('${c.id}')`;
          return `
            <div onclick="openCourseDetail('${c.id}')" class="cx-hero cx-t-${cxCoverTint(c)}" style="cursor:pointer;min-height:200px;">
              ${courseCoverOf(c) ? `<img class="photo" src="${escapeHtml(courseCoverOf(c))}" alt=""><div class="shade"></div>` : CX_WAVE}
              <span class="cx-badge">Enrolled</span>
              <div class="ttl" style="font-family:inherit;font-weight:700;font-size:22px;text-transform:uppercase;margin-top:14px;letter-spacing:-.005em;">${escapeHtml(c.title)}</div>
              <div class="sub">Lesson ${lessonNo} of ${total} · ${escapeHtml(stitchOrgName(c.org))}</div>
              <div class="row"><div class="prog"><i style="width:${pct}%"></i></div>
                <button onclick="event.stopPropagation();${go}" class="cx-resume">${cxIcon('play', 14)} Resume</button></div>
            </div>`;
        }

        let courseShowAll = false;
        function courseListHTML(){
          const pool = courseFilter === 'archived'
            ? allCourses.filter(c => c.archived && (canManageCourse(c) || enrolledCourseIds.includes(c.id)))
            : visibleCourses();
          if (!pool.length) {
            if (courseFilter === 'archived') return `<div class="cx-empty">No archived courses.</div>`;
            return `<div class="cx-empty">No courses yet.${canCreateCourses() ? ' Tap + to create the first one.' : ' New courses will show up here.'}</div>`;
          }
          const shown = pool.filter(courseMatchesFilters);
          const browsing = courseFilter === 'all' && !courseSearchQuery.trim();
          let html = '';
          if (browsing) {
            const cont = pool.find(c => enrolledCourseIds.includes(c.id) && coursePctOf(c) < 100);
            if (cont) html += `<div class="cx-sec"><h3>Continue learning</h3></div>` + courseContinueCardHTML(cont);
          }
          if (!shown.length) {
            return html + `<div class="cx-empty" style="margin-top:16px;">${courseFilter === 'mine' ? "You haven't enrolled in a course yet." : (courseFilter === 'teach' ? "You aren't teaching a course yet." : 'No courses match that.')}</div>`;
          }
          const limit = browsing && !courseShowAll && shown.length > 4;
          const list = limit ? shown.slice(0, 4) : shown;
          const head = browsing ? 'Explore' : (courseFilter === 'mine' ? 'Enrolled' : courseFilter === 'teach' ? 'Teaching' : courseFilter === 'archived' ? 'Archived' : 'Results');
          html += `<div class="cx-sec"><h3>${head}</h3>${browsing && shown.length > 4 ? `<button onclick="courseShowAll=!courseShowAll;refreshCoursesList()">${courseShowAll ? 'Show less' : 'See all'}</button>` : ''}</div>`;
          html += `<div class="cx-grid">${list.map(c => courseCardHTML(c)).join('')}</div><div class="cx-scroll-pad"></div>`;
          return html;
        }

        function courseChipsHTML(){
          const hasTeach = allCourses.some(c => !c.archived && canManageCourse(c));
          const hasArch = allCourses.some(c => c.archived && (canManageCourse(c) || enrolledCourseIds.includes(c.id)));
          const chips = [['all', 'All'], ['mine', 'Enrolled']].concat(hasTeach ? [['teach', 'Teaching']] : [], hasArch ? [['archived', 'Archived']] : []);
          return chips.map(([k, label]) => `<button onclick="setCourseFilter('${k}')" class="cx-pill${courseFilter === k ? ' on' : ''}">${label}</button>`).join('');
        }
        function refreshCoursesList(){
          const list = document.getElementById('courses-list'); if (list) list.innerHTML = courseListHTML();
          const chips = document.getElementById('courses-chips'); if (chips) chips.innerHTML = courseChipsHTML();
        }
        function setCourseFilter(k){ courseFilter = k; refreshCoursesList(); }
        function onCourseSearchInput(v){ courseSearchQuery = v || ''; refreshCoursesList(); }

        function coursesHomeHTML(){
          const n = visibleCourses().length;
          return `
            <div class="cx-count">${n} course${n === 1 ? '' : 's'}</div>
            ${courseCreatorHomeHTML()}
            ${n ? `
              <div class="cx-search">${cxIcon('search', 20)}<input id="course-search-input" class="bg-transparent" type="text" value="${escapeHtml(courseSearchQuery)}" oninput="onCourseSearchInput(this.value)" placeholder="Search courses" autocomplete="off"></div>
              <div id="courses-chips" class="cx-pills">${courseChipsHTML()}</div>` : ''}
            <div id="courses-list">${courseListHTML()}</div>
            ${canCreateCourses() ? `<button onclick="openNewCourse()" aria-label="Create a course" class="cx-fab">${cxIcon('plus', 26, 2.2)}</button>` : ''}`;
        }

        function openCourseDetail(id){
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
          const ic = { edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', personPlus: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 1 0 0-6M21 20c0-2-1-4-3-4.5"/>', chart: '<path d="M4 20V4M4 20h16M9 16v-5M14 16V8M19 16v-3"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>', logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>' };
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
            { onclick: `courseDetailMenuOpen=false; deleteCourse('${courseId}')`, icon: 'trash', label: 'Delete course', red: true }
          ]);
        }

        function courseSwitchModule(i){
          courseActiveModule = i;
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseDetailHTML();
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
                <div class="-mx-5 cx-hdr-w">${overlayHeader('Enroll', '20px', `openOverlay('courseDetail')`, null, { titleClass: 'truncate min-w-0 flex-1', deskCrumb: courseDeskCrumb(c.id, 'Enroll') })}</div>
                <div class="opp-fcard" style="padding:16px 18px;margin:6px 4px 14px;cursor:default;"><div class="ttl" style="font-size:16px;font-weight:700;line-height:1.3;color:var(--cx-ink,inherit);">${escapeHtml(c.title)}</div><div class="meta" style="margin-top:3px;font-size:13px;color:var(--cx-sub);">${escapeHtml(stitchOrgName(c.org))} · ${total} lesson${total === 1 ? '' : 's'}</div></div>
                <div class="cx-stats"><div class="cx-stat cx-t-green"><small>Price</small><b>${escapeHtml(coursePriceLabel(c))}</b></div><div class="cx-stat cx-t-purple"><small>Modules</small><b>${(c.modules || []).length}</b></div></div>
                <div style="font-size:14px;color:var(--cx-sub);line-height:1.5;">Add your details and accept the course terms to unlock all modules.</div>

                <label class="cx-lab" for="cx-enroll-name">Full name</label>
                <input id="cx-enroll-name" type="text" value="${escapeHtml(d.name)}" oninput="updateCourseEnrollField('name', this.value)" placeholder="Your full name" class="cx-inp">
                <label class="cx-lab" for="cx-enroll-email">Email <span style="font-weight:500;color:var(--cx-mut);">(optional)</span></label>
                <input id="cx-enroll-email" type="email" value="${escapeHtml(d.email)}" oninput="updateCourseEnrollField('email', this.value)" placeholder="you@example.com" class="cx-inp">

                <button onclick="toggleCourseEnrollAgree()" class="cx-check" style="margin-top:18px;">
                  <span class="bx ${d.agreed ? 'on' : ''}">${d.agreed ? cxIcon('check', 14, 3.2) : ''}</span>
                  <span style="font-size:13px;line-height:1.5;color:var(--cx-sub);">I agree to complete coursework honestly, follow ${escapeHtml(stitchOrgName(c.org))}'s community guidelines, and understand my progress may be visible to the course's organizers. I can end my enrollment at any time from the course page.</span>
                </button>
              </div>
              <div class="cx-fl">
                <button onclick="openOverlay('courseDetail')" class="cx-btn w" style="width:110px;">Back</button>
                <button onclick="submitCourseEnroll()" ${canSubmit ? '' : 'disabled'} data-why="Add your name and agree to the terms to continue." class="cx-btn p" style="${canSubmit ? '' : 'opacity:.4;'}">Confirm</button>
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
                    email: d.email.trim(),
                    username: (typeof profileData !== 'undefined' && profileData.username) || '',
                    enrolledAt: Date.now(),
                    progress: 0, done: 0, doneIds: [],
                  });
                }
                if (c.leftUsers) c.leftUsers = c.leftUsers.filter(u => u.id !== myId);
              }
              // Students can't write to the courses table directly
              courseReportSelf(courseId, 'enroll', { name: d.name.trim(), email: d.email.trim(), username: (typeof profileData !== 'undefined' && profileData.username) || '' });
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
                  ${[[String((c.modules || []).length), 'Modules'], [String(total), 'Lessons'], [coursePriceLabel(c), 'Price'], [String(c.enrolledCount || 0), 'Enrolled']].map(([v, l]) => `<div class="flex-1 rounded-2xl bg-gray-50 border border-gray-100 py-2.5 text-center"><div class="font-bold text-sm" style="color:${NAVY};">${escapeHtml(v)}</div><div class="text-[10.5px] text-gray-400">${l}</div></div>`).join('')}
                </div>
                ${!canManageCourse(c) ? `<button onclick="openReportClass('course','${escapeForJsAttr(c.id)}','${escapeForJsAttr(c.title)}')" class="text-[11px] font-semibold text-gray-400 mb-3 inline-flex items-center gap-1">${Icon('flag','w-3 h-3')} Report this course</button>` : ''}
                ${courseWelcomeVideoBlockHTML(c)}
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
                    ${canManageCourse(c) ? `<button onclick="openEditCourse('${c.id}')" class="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-semibold text-xs text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">${Icon('plus','w-3.5 h-3.5')} Add the first module</button>` : ''}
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
                    <button onclick="openCourseEnrollForm('${c.id}')" class="w-full flex items-center justify-center gap-2 rounded-full font-bold text-sm text-white mb-5" style="padding:14px 0;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 6px 18px rgba(65,105,225,0.35);">
                      ${Icon('plus','w-4 h-4')} Enroll${courseIsPaid(c) ? ' · ' + coursePriceLabel(c) : ' for free'}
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
                      <button onclick="openCourseCertificate('${c.id}')" class="w-full mt-3 flex items-center justify-center gap-2 rounded-full font-bold text-sm text-white" style="padding:13px 0;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 6px 18px rgba(65,105,225,0.3);">${Icon('trophy','w-4 h-4')} Get your certificate</button>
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
        function courseCreatorHomeHTML(){
          if (!canCreateCourses()) return '';
          const mine = allCourses.filter(c => !c.archived && c.createdBy && typeof currentUserId !== 'undefined' && c.createdBy === currentUserId);
          if (!mine.length) return '';
          courseKickCreatorWallet();
          const students = mine.reduce((n, c) => n + ((c.enrolledUsers || []).length || c.enrolledCount || 0), 0);
          const done = mine.reduce((n, c) => n + courseAnalyticsCollect(c).completed.length, 0);
          const tracked = mine.reduce((n, c) => n + (c.enrolledUsers || []).length, 0);
          const earned = courseEarnedTotal(mine);
          return `
            <div class="cx-stats" style="margin-top:0;">
              ${courseTileHTML('Earned', `<span class="js-course-earned" data-course="all">${earned === null ? '—' : courseMoneyShort(earned)}</span>`)}
              ${courseTileHTML('Students', String(students))}
              ${courseTileHTML('Completed', (tracked ? Math.round(done / tracked * 100) : 0) + '%')}
            </div>
            ${mine.filter(c => !(c.welcomeVideo && c.welcomeVideo.url)).map(c => `<button onclick="openCourseDetail('${c.id}')" class="cx-note cx-t-amber" style="width:100%;text-align:left;margin-bottom:10px;">${cxIcon('video', 18)}<span><b>${escapeHtml(c.title)}</b> needs a welcome video.</span></button>`).join('')}`;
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
          const tabBtn = (k, label) => `<button onclick="setCourseDetailTab('${k}')" class="${tab === k ? 'on' : ''}">${label}</button>`;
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
              </div>` : `
              <button onclick="openEditCourse('${c.id}')" class="cx-note cx-t-amber" style="width:100%;margin-bottom:12px;align-items:center;justify-content:center;font-weight:700;">${cxIcon('video', 18)} Add a welcome video (required)</button>`;
            const mods = (c.modules || []).map((m, mi) => {
              const st = A.modules[mi] || { pct: 0 };
              const n = (m.items || []).length;
              const stuck = mi === worst && A.modules.length > 1 && st.pct < 100;
              return `
                <div class="cx-mod ${stuck && users.length ? 'cx-t-amber' : ''}" ${stuck && users.length ? 'style="background:var(--tb);border-color:transparent;"' : ''}>
                  <div class="hd"><span style="flex:1;min-width:0;"><b ${stuck && users.length ? 'style="color:var(--tf);"' : ''}>Module ${mi + 1} · ${escapeHtml(m.title || 'Untitled')}</b><small>${n} part${n === 1 ? '' : 's'}${users.length ? ` · ${st.pct}% finish this` : ''}</small></span>${users.length ? `<span style="font-size:12.5px;font-weight:700;color:${stuck ? 'var(--tf)' : '#1E90FF'};">${st.pct}%</span>` : ''}</div>
                  ${users.length ? `<div class="cx-bar cx-t-${stuck ? 'amber' : 'blue'}" style="margin-bottom:${stuck ? '8px' : '12px'};"><i style="width:${st.pct}%"></i></div>` : ''}
                  ${stuck && users.length ? `<div style="font-size:12.5px;color:var(--tm);margin-bottom:10px;">Most people stop here. A shorter lesson might help.</div>` : ''}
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
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button onclick="openEngageAddModule('${c.id}')" class="cx-pill">Module</button>
                <button onclick="openEngageAddItem('${c.id}','video')" class="cx-pill">Video</button>
                <button onclick="openEngageAddItem('${c.id}','reading')" class="cx-pill">Reading</button>
                <button onclick="openEngageAddItem('${c.id}','gradedQuiz')" class="cx-pill">Quiz</button>
                <button onclick="openEngageAddItem('${c.id}','assignment')" class="cx-pill">Assignment</button>
                <button onclick="openEngageAddItem('${c.id}','project')" class="cx-pill">Project</button>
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
                  <button onclick="setCourseDetailTab('engage')">${cxIcon('megaphone', 20)}<span>Announce</span></button>
                  <button onclick="shareCourseLink('${c.id}')">${cxIcon('share', 20)}<span>Share</span></button>
                </div>
                <div class="cx-seg">${tabBtn('content', 'Content')}${tabBtn('resources', 'Resources' + (resources.length ? ' (' + resources.length + ')' : ''))}${tabBtn('engage', 'Updates' + (announcements.length ? ' (' + announcements.length + ')' : ''))}</div>
                ${body}
              </div>
              <div class="cx-fl"><button onclick="startCoursePreview()" class="cx-btn p">${cxIcon('eye', 18)} Preview as a student</button></div>
            </div>`;
        }

        // ---- Learning space for people who have enrolled ----
        function courseLearnHTML(c, total, done, pct){
          const tab = ['progress', 'resources', 'engage'].includes(courseDetailTab) ? courseDetailTab : 'lessons';
          const announcements = c.announcements || [];
          const next = courseNextItem(c);
          const sessions = (c.liveSessions || []).filter(l => !lectureIsExpired(l)).sort((a, b) => (b.status === 'live') - (a.status === 'live') || (a.date + a.time).localeCompare(b.date + b.time));
          const ls = sessions[0];
          const banner = ls ? courseSessionCardHTML(c, ls, false, true) : '';
          const tabBtn = (k, label) => `<button onclick="setCourseDetailTab('${k}')" class="${tab === k ? 'on' : ''}">${label}</button>`;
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
                <div class="cxs-mut" style="margin-top:10px;">${wk} lesson${wk === 1 ? '' : 's'} this week${wk >= goal ? ' · goal reached' : ' · ' + (goal - wk) + ' to reach your goal'}</div>
              </div>
              <div class="cxs-chips">
                ${chip(S.done.length + '/' + items.length, 'Lessons')}${chip(courseMinutesLabel(S.learned), 'Learned')}${chip(S.quizAvg === null ? '—' : S.quizAvg + '%', 'Quiz average')}
                ${chip(S.modsDone + '/' + S.mods.length, 'Modules done')}${chip(courseMinutesLabel(S.left), 'Time left')}${chip(S.startedAt ? courseShortDate(S.startedAt) : '—', 'Started')}
              </div>
              ${quizRows.length ? `<div class="cxs-sec">Quiz results</div><div class="cxs-quiz">${quizRows.map(([it, q]) => `<button onclick="openCourseItemDetail('${c.id}','${it.id}')"><span>${escapeHtml(it.title || 'Quiz')}</span><b class="${q.right === q.total ? 'full' : ''}">${q.right}/${q.total}</b></button>`).join('')}</div>` : ''}
              <button class="cxs-cert" ${pct === 100 ? `onclick="openCourseCertificate('${c.id}')"` : 'disabled'}>
                <span class="ic">${ICO.award}</span>
                <span style="flex:1;min-width:0;text-align:left;"><b>Certificate</b><small>${pct === 100 ? 'Ready. Tap to view it' : 'Finish ' + left + ' more lesson' + (left === 1 ? '' : 's') + ' to unlock it'}</small><span class="cxs-tr"><i style="width:${pct}%"></i></span></span>
              </button>`;
          } else {
            const ring = (() => { const r = 34, cc = 2 * Math.PI * r; return `<svg width="84" height="84" viewBox="0 0 84 84" class="cxs-ring"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--cxs-line)" stroke-width="9"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="#1e90ff" stroke-width="9" stroke-linecap="round" stroke-dasharray="${cc * pct / 100} ${cc}" transform="rotate(-90 42 42)"/><text x="42" y="48" text-anchor="middle">${pct}%</text></svg>`; })();
            const segs = items.slice(0, 40).map(it => { const p = isCourseItemComplete(it) ? 100 : (next && it.id === next.id && courseVideoPos[it.id] && courseItemMinutes(it) ? Math.min(90, Math.round(courseVideoPos[it.id] / 60 / courseItemMinutes(it) * 100)) : 0); return `<i style="background:${p === 100 ? '#1e90ff' : p ? `linear-gradient(90deg,#1e90ff ${p}%,var(--cxs-line) ${p}%)` : 'var(--cxs-line)'}"></i>`; }).join('');
            const nextPos = next ? Number(courseVideoPos[next.id] || 0) : 0;
            const cont = pct === 100 ? `
              <div class="cxs-cont"><small>COURSE COMPLETE</small><h4>You finished every lesson</h4>
                <div class="cxs-row" style="justify-content:space-between;"><span class="cxs-mut">${courseMinutesLabel(S.learned)} learned</span><button onclick="openCourseCertificate('${c.id}')" class="cxs-res">${sv(15)}<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/></svg>Certificate</button></div></div>`
              : next ? `
              <div class="cxs-cont" onclick="openCourseItemDetail('${c.id}','${next.id}')"><small>${S.done.length || nextPos ? 'CONTINUE WHERE YOU LEFT OFF' : 'START HERE'}</small><h4>${escapeHtml(next.title || 'Next lesson')}</h4>
                <div class="cxs-row" style="justify-content:space-between;"><span class="cxs-mut">${[next.duration ? escapeHtml(next.duration) : escapeHtml(courseItemTypeLabel(next.type)), nextPos > 5 ? fmtT(nextPos) + ' watched' : ''].filter(Boolean).join(' · ')}</span><button onclick="event.stopPropagation();openCourseItemDetail('${c.id}','${next.id}')" class="cxs-res">${ICO.play}${S.done.length || nextPos ? 'Resume' : 'Start'}</button></div></div>` : '';
            const node = (it) => {
              const isDone = isCourseItemComplete(it), isCur = !!(next && next.id === it.id);
              const q = courseQuizScoreOf(it);
              const sub = isDone ? 'Done' + (q ? ' · quiz ' + q.right + '/' + q.total : '')
                : isCur ? (courseVideoPos[it.id] ? 'In progress' : 'Up next')
                : [courseItemTypeLabel(it.type), it.duration].filter(Boolean).join(' · ');
              const bar = isCur && courseVideoPos[it.id] && courseItemMinutes(it) ? `<span class="cxs-mini"><i style="width:${Math.min(95, Math.round(courseVideoPos[it.id] / 60 / courseItemMinutes(it) * 100))}%"></i></span>` : '';
              return `<button class="cxs-node ${isDone ? 'done' : isCur ? 'cur' : 'todo'}" onclick="openCourseItemDetail('${c.id}','${it.id}')"><span class="dot">${isDone ? ICO.check : isCur ? ICO.play : ICO.lock}</span><span class="tx"><b>${escapeHtml(it.title || 'Untitled')}</b><small>${escapeHtml(sub)}</small>${bar}</span></button>`;
            };
            const groups = (c.modules || []).map((m, mi) => [`Module ${mi + 1} · ${escapeHtml(m.title || '')}`, m.items || []]).concat([['Final project', c.finalItems || []]]).filter(x => x[1].length);
            body = `
              <div class="cxs-card">
                <div class="cxs-row" style="gap:16px;">${ring}<div style="min-width:0;"><div class="cxs-big">${S.done.length} of ${items.length} lesson${items.length === 1 ? '' : 's'}</div><div class="cxs-mut" style="margin-top:4px;">${pct === 100 ? 'All done. Well done!' : curMod > -1 ? `You're on Module ${curMod + 1} · ${escapeHtml((c.modules[curMod] || {}).title || '')}` : 'Keep going'}</div></div></div>
                ${items.length ? `<div class="cxs-segs">${segs}</div>` : ''}
                <div class="cxs-row" style="justify-content:space-between;margin-top:10px;"><span class="cxs-mut">${S.startedAt ? 'Started ' + courseShortDate(S.startedAt) : ''}</span><span class="cxs-mut">${pct === 100 ? '' : S.left ? 'About ' + courseMinutesLabel(S.left) + ' left' : ''}</span></div>
              </div>
              ${cont}
              ${groups.length ? `<div class="cxs-sec">Your path</div>${groups.map(g => `<div class="cxs-mlabel">${g[0]}</div><div class="cxs-path">${g[1].map(node).join('')}</div>`).join('')}` : `<div class="cx-empty">No lessons have been added to this course yet.</div>`}
              ${c.welcomeVideo && c.welcomeVideo.url ? `<div class="cxs-sec">Welcome video</div>${courseWelcomeVideoBlockHTML(c)}` : ''}`;
          }
          const menu = courseOptionsSheetHTML([
            { onclick: `courseDetailMenuOpen=false; shareCourseLink('${c.id}')`, icon: 'share', label: 'Share course' },
            { onclick: `courseDetailMenuOpen=false; openReportClass('course','${escapeForJsAttr(c.id)}','${escapeForJsAttr(c.title)}')`, icon: 'flag', label: 'Report this course' },
            { onclick: `courseDetailMenuOpen=false; leaveCourse('${c.id}')`, icon: 'logout', label: 'End enrollment', red: true }
          ]);
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5 pb-8 cxs-page">
                <div class="-mx-5 ov-sticky-wrap cx-hdr-w cx-hdr-c">${menuOverlayHeader(escapeHtml(c.title), courseDetailMenuOpen, 'toggleCourseDetailMenu', menu, {backFn: 'overlayGoBack', shortDashes: true, dotsMenuIcon: true, titleLeft: true, deskCrumb: courseDeskCrumb(c.id)})}</div>
                ${banner}
                <div class="cx-seg" style="margin-top:6px;">${tabBtn('lessons', 'Lessons')}${tabBtn('progress', 'Progress')}${tabBtn('resources', 'Resources')}${tabBtn('engage', 'Updates' + (announcements.length ? ' (' + announcements.length + ')' : ''))}</div>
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
          const isLive = c.deliveryType === 'live';
          const mods = c.modules || [];
          const tab = (courseDetailTab === 'syllabus' || courseDetailTab === 'resources') ? courseDetailTab : 'overview';
          const tint = cxCoverTint(c);
          const photo = courseCoverOf(c);
          const totMin = courseAllItems(c).reduce((n, it) => n + courseItemMinutes(it), 0);
          const stats = [[String(total), 'Lessons', 'purple'], [totMin ? courseMinutesLabel(totMin) : String(mods.length), totMin ? 'Total' : 'Modules', 'blue'], [String(c.enrolledCount || 0), 'Enrolled', 'green']];
          const learnPts = (c.learn || []).filter(Boolean);
          const learnHTML = learnPts.length ? `<div class="cxs-learn"><h4>What you'll learn</h4>${learnPts.map(x => `<div class="li"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1e90ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg><span>${escapeHtml(x)}</span></div>`).join('')}${c.audience ? `<div class="cxs-mut" style="margin-top:8px;">For: ${escapeHtml(c.audience)}</div>` : ''}</div>` : '';
          const tabBtn = (k, label) => `<button onclick="setCourseDetailTab('${k}')" class="${tab === k ? 'on' : ''}">${label}</button>`;
          const modRow = (m, i) => {
            const n = (m.items || []).length;
            return `
            <button onclick="courseSwitchModule(${i});setCourseDetailTab('syllabus')" class="cx-mod cx-t-${tint}" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;">
              <span class="cx-chip" style="${i === 0 ? '' : 'background:var(--cx-field);color:var(--cx-mut);'}">${i === 0 ? cxIcon('play', 16) : cxIcon('lock', 17)}</span>
              <span style="flex:1;min-width:0;">
                <span style="display:block;font-weight:600;font-size:15px;color:var(--cx-fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Module ${i + 1} · ${escapeHtml(m.title || 'Untitled')}</span>
                <span style="display:block;font-size:12.5px;color:var(--cx-mut);">${n} lesson${n === 1 ? '' : 's'}${i === 0 ? ' · Free preview' : ''}</span>
              </span>
              <span style="color:var(--cx-mut);display:flex;">${cxIcon('right', 18)}</span>
            </button>`;
          };
          // "What is inside": cards styled like the minimized call card; open by default, tap the arrow to close
          const wiCard = (m, i) => {
            const its = m.items || [];
            const min = its.reduce((n, it) => n + courseItemMinutes(it), 0);
            const closed = !!courseWiClosed[c.id + ':' + i];
            const sub = its.length + ' lesson' + (its.length === 1 ? '' : 's') + (min ? ' · ' + courseMinutesLabel(min) : '');
            return `<div class="cxw-card">
              <div role="button" tabindex="0" class="cxw-top" onclick="openCourseWi('${c.id}',${i})"><span class="num">${i + 1}</span><span class="tx"><b><span class="tt">${escapeHtml(m.title || 'Untitled')}</span>${i === 0 ? '<span class="free">Free preview</span>' : ''}</b><small>${sub}</small></span><span class="chev" role="button" aria-label="Show or hide lessons" onclick="event.stopPropagation();toggleCourseWi('${c.id}',${i})"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${closed ? '<path d="M6 9l6 6 6-6"/>' : '<path d="M6 15l6-6 6 6"/>'}</svg></span></div>
              ${closed || !its.length ? '' : `<div class="cxw-ls">${its.map(it => `<div class="li" onclick="openCourseWiItem('${c.id}',${i},'${it.id}')" style="cursor:pointer;"><span>${escapeHtml(it.title || 'Untitled')}</span><em>${escapeHtml(it.duration || courseItemTypeLabel(it.type))}</em></div>`).join('')}</div>`}
            </div>`;
          };
          const totMods = mods.length, shown = courseWiAll[c.id] ? mods : mods.slice(0, 4);
          const wiHTML = !totMods ? '' : `<div class="cxs-sec" style="margin:18px 2px 2px;">What is inside</div><div class="cxs-mut" style="margin:0 2px 12px;">${totMods} module${totMods === 1 ? '' : 's'} · ${total} lesson${total === 1 ? '' : 's'}${totMin ? ' · ' + courseMinutesLabel(totMin) : ''}</div>${shown.map((m, i) => wiCard(m, i)).join('')}${totMods > 4 ? `<button type="button" class="cxw-all" onclick="toggleCourseWiAll('${c.id}')">${courseWiAll[c.id] ? 'Show fewer' : 'See all ' + totMods + ' modules'}</button>` : ''}`;
          let body = '';
          if (tab === 'resources') {
            body = courseResourcesTabHTML(c, false);
          } else if (tab === 'syllabus') {
            body = !mods.length ? `<div class="cx-empty">No modules have been added to this course yet.</div>` : `
              <div style="margin-top:6px;">${mods.map((m, i) => wiCard(m, i)).join('')}</div>
              ${mods[0] && (mods[0].items || []).length ? `
                <div class="cx-sec"><h3>Free preview · ${escapeHtml(mods[0].title || 'Module 1')}</h3></div>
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
              <button onclick="${coursePreviewAsStudent ? 'exitCoursePreview()' : 'overlayGoBack()'}" aria-label="Back" class="cx-detail-back absolute flex items-center justify-center rounded-full" style="top:14px;left:16px;width:40px;height:40px;z-index:30;background:#ffffff;box-shadow:0 2px 10px rgba(11,31,63,.18);color:#1e90ff;">${Icon('arrowLeft', 'w-5 h-5')}</button>
              <div class="flex-1 overflow-y-auto no-scrollbar" style="padding:0 20px 120px;">
                <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr" style="margin-left:-20px;margin-right:-20px;"><div class="ws-crumb">${courseDeskCrumb(c.id).map((x, i, a) => (i === a.length - 1 || !x[1]) ? `<b>${x[0]}</b>` : `<button type="button" onclick="${x[1]}">${x[0]}</button>`).join('<i>|</i>')}</div></div>
                <div class="cx-detail-gap" style="height:64px;"></div>
                <div class="cx-hero cx-t-${tint}${photo ? '' : ' cx-hero-plain'}" style="min-height:${photo ? '220px' : '0'};display:flex;flex-direction:column;">
                  ${photo ? `<img class="photo" src="${escapeHtml(photo)}" alt=""><div class="shade"></div>` : ''}
                  <div style="display:flex;gap:8px;align-items:center;">${isLive ? `<span class="cx-badge">Live sessions</span>` : ''}<span class="cx-badge" style="margin-left:auto;">${escapeHtml(coursePriceLabel(c))}</span></div>
                  <div style="margin-top:auto;padding-top:${photo ? '46px' : '10px'};">
                    <div class="ttl">${escapeHtml(c.title)}</div>
                    <button onclick="openCourseEnrolledPeople('${c.id}')" class="sub" style="display:block;text-align:left;">by ${escapeHtml(stitchOrgName(c.org))}</button>
                  </div>
                </div>
                <div class="cx-stats">${stats.map(([v, l, t]) => `<div class="cx-stat cx-t-${t}"><small>${l}</small><b>${escapeHtml(v)}</b></div>`).join('')}</div>
                <div class="cx-seg">${tabBtn('overview', 'Overview')}${tabBtn('syllabus', 'Syllabus')}${tabBtn('resources', 'Resources')}</div>
                ${body}
              </div>
              <div class="cx-fl">
                ${coursePreviewAsStudent ? '' : `<button onclick="shareCourseLink('${c.id}')" aria-label="Share" class="cx-btn w" style="width:52px;padding:0;">${cxIcon('share', 20)}</button>`}
                <button onclick="${coursePreviewAsStudent ? 'exitCoursePreview()' : `openCourseEnrollForm('${c.id}')`}" class="cx-btn p">${coursePreviewAsStudent ? 'Exit preview' : 'Enroll' + (courseIsPaid(c) ? ' · ' + escapeHtml(coursePriceLabel(c)) : ' for free')}</button>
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
          const lecture = { id: 'lec-' + Date.now(), title: c.title + ' · Live Session', date: '', time: '', status: 'live' };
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
          return day + ' · ' + formatTime12(l.time);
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
          if (!pills && !list.length) return '';
          return `<div class="mb-2">${pills}${list.map(l => courseSessionCardHTML(c, l, mgr, enrolled)).join('')}</div>`;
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
                <div class="text-xs text-gray-400">${courseResInfo(r.type)[1]}${r.fileName ? ' · ' + escapeHtml(r.fileName) : ''}${r.duration ? ' · ' + escapeHtml(r.duration) : ''}${r.url ? '' : ' · No link added yet'}</div>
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
                  : `<button type="button" onclick="pickCourseResourceFile()" class="cx-res-up">${Icon('upload','w-5 h-5')}<span><b>Upload a file</b><small>PDF, Word, PowerPoint, Excel or text · up to 50 MB</small></span></button>`}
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
          const typeIcon = { video:'video', image:'camera', audio:'mic', reading:'book', assignment:'doc', project:'book', practiceQuiz:'help', gradedQuiz:'help' };
          return `
            <div class="grid grid-cols-2 gap-2 mb-4">
              <button onclick="openEngageAddModule('${course.id}')" class="flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500">${Icon('plus','w-3.5 h-3.5')} Add Module</button>
              <button onclick="openEngageAddItem('${course.id}','video')" class="flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500">${Icon('plus','w-3.5 h-3.5')} Add Part</button>
              <button onclick="openEngageAddItem('${course.id}','gradedQuiz')" class="flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500">${Icon('plus','w-3.5 h-3.5')} Add Quiz</button>
              <button onclick="openEngageAddItem('${course.id}','assignment')" class="flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500">${Icon('plus','w-3.5 h-3.5')} Add Assignment</button>
              <button onclick="openEngageAddItem('${course.id}','project')" class="flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold border border-dashed border-gray-300 text-gray-500 col-span-2">${Icon('plus','w-3.5 h-3.5')} Add Project</button>
            </div>
            <div class="text-sm font-bold text-gray-700 mb-2">Parts, Quizzes, Assignments &amp; Projects</div>
            ${items.length ? `<div class="cxl-list">${items.map(({ mi, ii, moduleTitle, item }) => `
              <button onclick="openEngageItem('${course.id}', ${mi}, ${ii})" class="cxl-row">
                <span class="ic">${Icon(typeIcon[item.type] || 'doc', 'w-5 h-5')}</span>
                <span class="tx"><b>${escapeHtml(item.title || 'Untitled')}</b><small>${[courseItemTypeLabel(item.type), item.duration].filter(Boolean).map(escapeHtml).join(' · ')} · ${escapeHtml(moduleTitle)}</small></span>
                <span class="ar">${RowArrow('w-4 h-4')}</span>
              </button>`).join('')}</div>` : `
              <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-6 text-center text-gray-500 text-sm mb-2">No parts, quizzes, assignments, or projects yet -- add one above.</div>`}
            <div class="text-sm font-bold text-gray-700 mt-5 mb-2">Announcements</div>`;
        }

        function courseEngageTabHTML(course){
          const list = course.announcements || [];
          const isAdmin = canManageCourse(course);
          return `
            ${courseEngageQuizAssignmentSectionHTML(course)}
            ${isAdmin ? `
              <div class="bg-white rounded-3xl p-4 mb-4 shadow-sm border border-gray-100">
                <textarea id="course-announcement-input" oninput="courseAnnouncementDraft=this.value" placeholder="Share an update with everyone browsing this course..." class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm outline-none resize-none" rows="3">${escapeHtml(courseAnnouncementDraft)}</textarea>
                <button onclick="postCourseAnnouncement('${course.id}')" class="w-full mt-2 flex items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">
                  ${Icon('plus','w-4 h-4')} Post Announcement
                </button>
              </div>` : ''}
            ${list.length ? list.slice().reverse().map((a, revIdx) => {
              const i = list.length - 1 - revIdx; 
              return `
                <div class="bg-white rounded-3xl p-4 mb-3 shadow-sm border border-gray-100">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <div class="flex items-center gap-2 min-w-0">
                      <div class="w-8 h-8 rounded-2xl flex items-center justify-center flex-shrink-0 text-white text-xs font-bold" style="background:${NAVY};">${Icon('bellOutline','w-4 h-4')}</div>
                      <div class="min-w-0">
                        <div class="text-sm font-bold text-gray-800 truncate">${escapeHtml(TEAM_STITCH_TEACHER)}</div>
                        <div class="text-xs text-gray-400">${escapeHtml(new Date(a.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))}</div>
                      </div>
                    </div>
                    ${isAdmin ? `<button onclick="deleteCourseAnnouncement('${course.id}', ${i})" class="text-gray-400 flex-shrink-0">${Icon('trash','w-4 h-4')}</button>` : ''}
                  </div>
                  <div class="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">${escapeHtml(a.text)}</div>
                </div>`;
            }).join('') : `
              <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">No announcements yet. ${isAdmin ? 'Post one above and it will show up here for everyone.' : 'Check back for updates from ' + escapeHtml(TEAM_STITCH_TEACHER) + '.'}</div>`}`;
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
                <button onclick="${onclick}" class="pill-cta w-full inline-flex items-center justify-center gap-2 text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);padding:0.85rem 1.1rem;">${iconHtml || ''}${label}</button>
              </div>
            </div>`;
        }

        function courseAddModuleHTML(){
          const d = courseAddModuleDraft;
          const bar = (n) => `<div class="cam-step"><i><b class="${n === 1 ? 'on' : 'done'}"></b><b class="${n === 2 ? 'on' : ''}"></b></i>Step ${n} of 2 · ${n === 1 ? 'About' : 'Parts'}</div>`;
          if (d.step === 2) {
            const t = courseAddModuleTarget();
            if (!t.m) { d.step = 1; return courseAddModuleHTML(); }
            const items = t.m.items || [];
            const sv = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
            const tIco = { video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', gradedQuiz: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>', practiceQuiz: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>', assignment: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', project: '<path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>' };
            const meta = it => [courseItemTypeLabel(it.type), courseItemIsQuiz(it.type) ? ((it.questions || []).length + ' question' + ((it.questions || []).length === 1 ? '' : 's')) : it.duration].filter(Boolean).join(' · ');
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

        // ---- the AI reader for files in any layout (uses the poster's Stittch tokens) ----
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
            ' Stittch AI can read it in any layout. This uses some of your Stittch tokens.</p>' +
            '<button type="button" class="go" onclick="closeCourseAddSheet();courseQuizAiYes()">Use AI</button><button type="button" class="no" onclick="closeCourseAddSheet();courseQuizAiNo()">' + (n ? 'Use the ' + n + ' found' : 'Cancel') + '</button>';
          document.body.appendChild(dim); document.body.appendChild(sh);
        }
        async function courseQuizAiYes(){
          if (!courseQuizImport) return;
          courseQuizImport.busy = 'Stittch AI is reading your file...';
          rerenderCourseItemPage();
          try { courseQuizImportShow(await courseAiParseQuestions(courseQuizImport.text || '')); }
          catch (err) {
            const had = (courseQuizImport.items || []).length;
            courseQuizImport.busy = null;
            if (!had) courseQuizImport = null;
            rerenderCourseItemPage();
            if (!(err && err.lowTokens)) openAppAlertModal((err && err.message) || "Stittch AI couldn't read that file. Please try again.");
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
          openAppAlertModal('Number each question, put each option on its own line starting with A, B, C or D, and add an "Answer:" line after the options. For example:\n\n1. What is scarcity?\nA. Too much of everything\nB. Limited resources, unlimited wants\nC. Free goods\nAnswer: B\n\nFiles in any other layout can still be read with Stittch AI.');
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
                  <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2 block">Questions${d.questions.length > 1 ? ' · ' + d.questions.length : ''}</label>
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
          const meta = [courseItemTypeLabel(item.type), item.duration].filter(Boolean).map(escapeHtml).join(' · ');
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

        function openCourseItemDetail(courseId, itemId){
          const gc = allCourses.find(x => x.id === courseId);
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
          pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = courseItemDetailHTML();
          queueSaveUserState();
        }

        function submitCourseQuiz(){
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
          if (item && !wasDone) setTimeout(() => showCourseLessonDone(allCourses.find(x => x.id === currentCourseId), item), 900);
        }

        // ---- Quiz time limit: the Duration of a quiz is enforced. The clock starts when the student taps Start,
        // keeps running if they leave the page, and the quiz is handed in by itself when time runs out. ----
        function courseQuizSeconds(it){ return courseItemIsQuiz(it && it.type) ? courseItemMinutes(it) * 60 : 0; }
        function courseQuizClockKey(itemId){ return 'stx-qclock-' + (currentUserId || 'guest') + '-' + itemId; }
        function courseQuizDeadline(itemId){ try { const v = parseInt(localStorage.getItem(courseQuizClockKey(itemId)), 10); return v > 0 ? v : 0; } catch(e){ return 0; } }
        function courseQuizTimed(c, it){ return !!(courseQuizSeconds(it) && courseIsStudentView(c) && !courseQuizSubmitted[it.id]); }
        function startCourseQuiz(){
          const { course, item } = findCourseItem(); if (!item) return;
          try { localStorage.setItem(courseQuizClockKey(item.id), String(Date.now() + courseQuizSeconds(item) * 1000)); } catch(e){}
          const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseItemDetailHTML();
          courseQuizClockRun();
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
        function courseItemGoBack(){ courseItemMenuOpen = false; openCourseDetail(currentCourseId); }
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
              <div class="medal"><svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#1e90ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg></div>
              <h2>${pct === 100 ? 'Course complete' : 'Lesson complete'}</h2>
              <p>${escapeHtml(it.title || 'This lesson')} is done.<br>${next && next.type === 'gradedQuiz' && pct !== 100 ? `Next is a quiz: ${escapeHtml(next.title || 'Quiz')}. You need ${coursePassMarkOf(next)}% to go on.` : pct === 100 ? 'You finished every lesson in this course.' : `You are ${pct}% through the course.`}</p>
              <div class="trio">${q ? box(q.right + '/' + q.total, 'Quiz score') : box(courseItemTypeLabel(it.type), 'Finished')}${box(courseMinutesLabel(courseItemMinutes(it)), 'Learned')}${box(String(left), left === 1 ? 'Lesson left' : 'Lessons left')}</div>
              <div class="pb"><div class="cxs-row" style="justify-content:space-between;"><b style="font-size:14px;">Course progress</b><span class="cxs-mut">${S.done.length} of ${S.items.length} · ${pct}%</span></div><div class="tr"><i style="width:${pct}%"></i></div></div>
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

        function courseItemDetailHTML(){
          const { course, item } = findCourseItem();
          if (!course || !item) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const isQuiz = courseItemIsQuiz(item.type);
          const done = isCourseItemComplete(item);
          const media = (box) => `<div class="bg-black overflow-hidden flex items-center justify-center" style="border-radius:28px;${box}">`;
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
              <div class="flex-1 overflow-y-auto no-scrollbar px-5" style="padding-bottom:${isQuiz ? '40' : '110'}px;">
<div class="-mx-5 ov-sticky-wrap cx-hdr-w cx-hdr-c">${menuOverlayHeader(escapeHtml(item.title), courseItemMenuOpen, 'toggleCourseItemMenu', courseItemMenuHTML(course, item), {backFn: 'courseItemGoBack', shortDashes: true, dotsMenuIcon: true, titleLeft: true, deskCrumb: courseDeskCrumb(course.id, item.title)})}</div>
                <div style="display:flex;gap:8px;margin:2px 0 14px;"><span class="cxs-pill">${escapeHtml(courseItemTypeLabel(item.type))}</span>${item.duration ? `<span class="cxs-pill">${cxIcon('clock', 13, 2.4)} ${escapeHtml(item.duration)}</span>` : ''}${done ? `<span class="cxs-pill cxs-pdone">${cxIcon('check', 13, 2.6)} Completed</span>` : ''}</div>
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
                  <div style="font-size:14.5px;line-height:1.65;color:var(--cx-sub);margin-bottom:18px;">${item.description ? renderRichText(item.description) : 'No additional content was added for this item yet.'}</div>` : ''}
                ${isQuiz ? courseQuizFormHTML(item) : ''}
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
            if (!end) return `<div class="cxq-start"><div class="ic">${cxIcon('clock', 26, 2.2)}</div><b>This quiz is timed</b>
              <p>You have <strong>${courseMinutesLabel(secs / 60)}</strong> for ${courseQuizQIdx(item).length} question${courseQuizQIdx(item).length === 1 ? '' : 's'}${item.type === 'gradedQuiz' ? ` and need <strong>${coursePassMarkOf(item)}%</strong> to pass` : ''}. The clock starts when you tap Start and keeps running if you leave. When time runs out, the quiz is handed in by itself.</p>
              <button onclick="startCourseQuiz()" class="cx-btn p">Start quiz</button></div>`;
            if (Date.now() >= end) setTimeout(() => { if (!courseQuizSubmitted[item.id] && currentCourseItemId === item.id) { submitCourseQuiz(); openAppAlertModal("Time's up. Your quiz was handed in with the answers you had picked."); } }, 50);
            else setTimeout(courseQuizClockRun, 0);
          }
          const idxs = courseQuizQIdx(item);   // this student's questions (a random mix when the quiz is a question bank)
          let score = 0;
          if (submitted) idxs.forEach(i => { if (answers[i] === all[i].correct) score++; });
          const questions = idxs.map(i => all[i]);
          const qEnd = qc0 && courseQuizTimed(qc0, item) ? courseQuizDeadline(item.id) : 0;
          const qLeft = qEnd ? Math.max(0, Math.ceil((qEnd - Date.now()) / 1000)) : 0;
          return `${qEnd ? `<div class="cxq-timer ${qLeft <= 60 ? 'low' : ''}" id="cxq-timer" data-end="${qEnd}" data-item="${item.id}">${cxIcon('clock', 16, 2.4)}<b>${Math.floor(qLeft / 60)}:${String(qLeft % 60).padStart(2, '0')}</b><span>left</span></div>` : ''}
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
                  else if (selected) cls = `border-[${NAVY}]`;
                  return `<button ${submitted ? 'disabled' : `onclick="selectQuizAnswer(${qi},${oi})"`} class="w-full text-left px-4 py-2.5 rounded-2xl border mb-2 text-sm font-medium ${cls}">${escapeHtml(opt)}</button>`;
                }).join('')}
              </div>`; }).join('')}
            ${submitted
              ? (() => {
                  const c = allCourses.find(x => x.id === currentCourseId);
                  const pct = questions.length ? Math.round(score / questions.length * 100) : 0;
                  if (item.type !== 'gradedQuiz') return `<div class="text-center font-bold text-gray-700 mb-4">Score: ${score}/${questions.length}</div>`;
                  const pm = coursePassMarkOf(item), ok = pct >= pm;
                  const all2 = c ? courseAllItems(c) : []; const k2 = all2.findIndex(x => x.id === item.id); const nx = k2 > -1 ? all2[k2 + 1] : null;
                  return `<div class="cxq-res ${ok ? 'ok' : 'no'}"><b>${pct}%</b><span>${score} of ${questions.length} right · pass mark ${pm}%</span>
                    <p>${ok ? 'You passed this quiz.' : `You need ${pm}% to pass. Go over the lesson again, then try the quiz once more.`}</p>
                    ${ok ? (nx && c ? `<button onclick="courseLessonNext('${c.id}','${nx.id}')" class="cx-btn p cx-next">Next${cxIcon('right', 18, 2.6)}</button>` : '')
                         : `<button onclick="retryCourseQuiz()" class="cx-btn p">Try again</button>`}</div>`;
                })()
              : `<button onclick="submitCourseQuiz()" class="ink-btn w-full flex items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm text-white mb-4">Submit</button>`}
            ${courseQuizSubmissionHTML(item)}`;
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
                  <div class="text-xs text-gray-400 truncate">${courseResInfo(r.type)[1]}${r.fileName ? ' · ' + escapeHtml(r.fileName) : ''}${r.duration ? ' · ' + escapeHtml(r.duration) : ''}${r.url ? '' : ' · No link yet'}</div>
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
          if (!d.welcomeVideo || !d.welcomeVideo.url) { window.__courseWelcomeErr = true; rerenderNewCourseOverlay(); openAppAlertModal('Please add a welcome video to continue. Students see it first.'); return; }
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
        function setCourseStudentsFilter(k){ courseStudentsFilter = k; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = courseEnrolledPeopleHTML(); }
        function courseStudentRowHTML(p, last){
          const pct = Math.max(0, Math.min(100, Number(p.progress) || 0));
          const hasP = p.progress !== undefined;
          const tint = pct >= 100 ? 'green' : 'blue';
          return `
            <div class="cx-person cx-t-${tint}">
              <div class="av">${escapeHtml(((p.name || p.username || '?').trim()[0] || '?').toUpperCase())}</div>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:600;font-size:14.5px;color:var(--cx-fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name || 'Unnamed')}</div>
                <div style="font-size:12.5px;color:var(--cx-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.username ? '@' + escapeHtml(p.username) : ''}${p.username && p.email ? ' · ' : ''}${p.email ? escapeHtml(p.email) : ''}</div>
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
                <button onclick="openCourseAnalytics('${c.id}')" class="cx-btn p" style="height:46px;font-size:14px;">${cxIcon('chart', 17)} Full analytics</button>
                <button onclick="openCourseDetail('${c.id}'); setTimeout(function(){ setCourseDetailTab('engage'); }, 0);" class="cx-btn w" style="height:46px;font-size:14px;box-shadow:none;background:var(--cx-pill);color:var(--cx-fg);">${cxIcon('megaphone', 17)} Announce</button>
              </div>
              <div class="cx-pills" style="margin-bottom:12px;">
                ${filters.map(([k, label, n]) => `<button onclick="setCourseStudentsFilter('${k}')" class="cx-pill${courseStudentsFilter === k ? ' on' : ''}">${label} · ${n}</button>`).join('')}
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
              <div class="ph-av w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">${Icon('user','w-4 h-4')}</div>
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
              doc.addImage('data:image/png;base64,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', 'PNG', M, PH - 9 - 0.95 - LH * 0.52, LW, LH, 'stitch-logo', 'FAST');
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

        async function loadCoursesRemote(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data, error } = await sb.from(COURSES_TABLE).select('*');
            if (error) { console.warn('Loading courses from Supabase failed (see courses table SQL comment above):', error); return; }
            if (!data) return;
            allCourses = data
              .map(row => (row.data && typeof row.data === 'object') ? Object.assign({}, row.data, { id: row.id, createdBy: row.created_by || null }) : null)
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
            const incoming = (row.data && typeof row.data === 'object') ? Object.assign({}, row.data, { id: row.id, createdBy: row.created_by || null }) : null;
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
              const studyContentEl = document.getElementById('study-content');
              if (studyContentEl) studyContentEl.innerHTML = studyContent();
              else if (typeof renderStudy === 'function') renderStudy();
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
                <div class="text-[11px] font-bold uppercase tracking-wide text-gray-400" style="margin-top:14px;">Step ${step} of 4 · ${stepLabels[step - 1]}</div>
              </div>
            </div>
            <div class="flex-1 overflow-y-auto cx-form">
            <div class="px-5" style="padding-top:12px;padding-bottom:110px;">
              ${step === 1 ? `
              ${(() => {
                const ph = courseIsRealCover(d.photo) ? d.photo : '';
                return '<div class="mb-4"><label class="text-xs font-bold uppercase tracking-wide mb-1 block" style="color:#9ca3af;">Course cover photo <span style="text-transform:none;font-weight:500;">(optional)</span></label>' +
                  '<div class="relative rounded-2xl overflow-hidden mb-3" style="height:128px;' + (ph ? '' : 'border:1.5px dashed #d1d5db;background:rgba(10,37,64,.03);') + '">' +
                  (ph ? '<img src="' + ph + '" class="w-full h-full object-cover" alt=""><button type="button" onclick="clearCourseCover()" aria-label="Remove" class="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-white" style="background:rgba(0,0,0,0.5);font-size:16px;line-height:1;">&times;</button>'
                      : '<div class="w-full h-full flex items-center justify-center text-center px-6" style="font-size:13px;font-weight:600;color:#9ca3af;">No photo? Your course shows as a clean white card.</div>') +
                  '</div><button type="button" onclick="triggerCoursePhotoUpload()" class="flex items-center justify-center gap-2 w-full" style="height:42px;border-radius:21px;font-size:14px;font-weight:700;color:#0a2540;background:rgba(10,37,64,.06);">' +
                  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>' + (ph ? 'Change picture' : 'Upload a picture') + '</button></div>';
              })()}
              ${(() => {
                const wv = d.welcomeVideo;
                const err = !!window.__courseWelcomeErr && !(wv && wv.url);
                return `
                <div class="mb-4">
                  <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Welcome video <span style="color:#ef4444;">*</span></label>
                  <input type="file" id="course-welcome-input" accept="video/*" class="hidden" onchange="handleCourseWelcomeSelected(event)">
                  ${wv && wv.url ? `
                    <div class="relative rounded-2xl overflow-hidden bg-black" style="aspect-ratio:16/9;">
                      <video src="${escapeHtml(wv.url)}#t=1" data-thumb="1" class="w-full h-full object-cover" controls controlsList="nodownload noplaybackrate" playsinline preload="metadata"></video>
                      ${wv.uploading ? `<div class="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 text-white text-xs font-semibold"><span class="cx-btn-spin"></span>Uploading...</div>` : ''}
                      <button onclick="removeCourseWelcomeVideo()" aria-label="Remove welcome video" class="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">${IconBold('close','w-4 h-4')}</button>
                    </div>` : `
                    <button onclick="document.getElementById('course-welcome-input').click()" class="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-semibold text-sm border border-dashed text-gray-500" style="border-color:${err ? '#ef4444' : '#d1d5db'};${err ? 'color:#ef4444;' : ''}">
                      ${Icon('video','w-4 h-4')} Upload a welcome video
                    </button>`}
                  ${err ? `<div class="text-xs" style="margin-top:3px;color:#ef4444;">A welcome video is required.</div>` : ''}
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
                    <div class="min-w-0 flex-1"><div class="font-bold text-base text-gray-800 truncate">${escapeHtml(d.title || 'Untitled course')}</div><div class="text-xs text-gray-400" style="margin:3px 0 6px;">${d.modules.length} module${d.modules.length === 1 ? '' : 's'} · ${parts} part${parts === 1 ? '' : 's'}</div><span class="text-xs font-bold" style="color:${price > 0 ? '#1E90FF' : '#059669'};">${price > 0 ? sym + price : 'Free'}</span></div>
                  </div>
                  ${(() => {
                    const checks = [
                      [!!(d.welcomeVideo && d.welcomeVideo.url), 'Welcome video', 1],
                      [!!(d.photo && d.title.trim()), 'Cover and title', 1],
                      [!!d.description.trim(), 'Description', 2],
                      [parts > 0, 'At least one module with a part', 3],
                    ];
                    const done = checks.filter(c => c[0]).length;
                    return `<div class="flex items-center justify-between" style="margin:18px 0 8px;"><span style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;font-size:16px;color:#1f2937;">Before you publish</span><span class="text-xs text-gray-400">${done} of ${checks.length} done</span></div>
                    <div class="bg-white rounded-3xl shadow-sm" style="padding:0 16px;">${checks.map((c, i) => row(c[0], c[1], c[2], i === 0)).join('')}</div>
                    <div class="text-xs text-gray-400" style="margin-top:10px;">Resources are optional${(d.resources || []).length ? ' (' + d.resources.length + ' added)' : ''}.</div>`;
                  })()}
                  ${price > 0 ? `<div class="bg-white rounded-3xl p-4 mt-4" style="box-shadow:0 4px 18px rgba(15,23,42,.08);border:1px solid rgba(0,0,0,.04);"><div class="text-[11px] font-bold uppercase tracking-wide text-gray-400">You earn</div><div class="text-sm mt-1"><b>${sym}${net}</b> from each ${sym}${price} sale <span class="text-gray-400">· Stittch keeps ${PAID_SELLER_SHARE_PCT}%</span></div></div>` : ''}`;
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
                    <div class="text-xs text-gray-400">${courseItemTypeLabel(it.type)}${it.duration ? ' · ' + escapeHtml(it.duration) : ''}</div>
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
                      <div class="text-xs text-gray-400">${courseItemTypeLabel(it.type)}${it.duration ? ' · ' + escapeHtml(it.duration) : ''}</div>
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
                <button onclick="confirmAddCourseItem()" class="flex-1 rounded-full py-2 font-semibold text-xs text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">${d.mediaUploading ? 'Uploading...' : (isEditing ? 'Save Changes' : 'Add')}</button>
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

        let classesChannel = null;
        let classesSubscribedForUserId = null;
        async function subscribeToClassesRealtime(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (classesChannel && classesSubscribedForUserId === myId) return;
          if (classesChannel) { try { sb.removeChannel(classesChannel); } catch (e) {  } classesChannel = null; }
          classesSubscribedForUserId = myId;
          classesChannel = sb.channel('classes-catalog:' + myId)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: CLASSES_TABLE }, (payload) => applyRemoteClassDelete(payload))
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: CLASSES_TABLE }, (payload) => applyRemoteClassUpdate(payload))
            .subscribe();
        }

        // ---- Realtime class sync (join/update/delete) ----
        function applyRemoteClassUpdate(payload){
          const row = payload && payload.new;
          if (!row || !row.id) return;
          const idx = myClasses.findIndex(c => c.id === row.id);
          if (idx === -1) {
            // A space I was just let into (my join request was approved): add it right away
            const meId = (typeof classesSubscribedForUserId !== 'undefined' && classesSubscribedForUserId) || null;
            if (meId && Array.isArray(row.members) && row.members.includes(meId)) { adoptNewlyJoinedClass(row, meId); }
            return;
          }
          const prev = myClasses[idx];
          {
            // I'm no longer in the member list (I left, or was taken out): drop the space right away
            const meNow = (typeof classesSubscribedForUserId !== 'undefined' && classesSubscribedForUserId) || null;
            if (meNow && prev.role !== 'teacher' && Array.isArray(row.members) && !row.members.includes(meNow)) {
              applyRemoteClassDelete({ old: { id: row.id } });
              return;
            }
          }
          const notifyMe = prev.role !== 'teacher';
          const isTeacherHere = prev.role === 'teacher';
          const prevAnnouncementIds = notifyMe ? new Set((prev.announcements || []).map(a => a.id)) : null;
          const prevClassworkIds = notifyMe ? new Set((prev.classwork || []).map(w => w.id)) : null;
          // A teacher never gets pinged for their own announcements/classwork above, but they do
          // need to know the moment someone is waiting on them
          const prevPendingIds = isTeacherHere ? new Set((prev.pendingRequests || []).map(r => r.userId)) : null;
          const prevMemberIds = isTeacherHere ? new Set(prev.members || []) : null;
          myClasses[idx] = Object.assign({}, prev, row.data || {}, {
            id: prev.id, code: prev.code, teacherId: prev.teacherId, role: prev.role,
            members: Array.isArray(row.members) ? row.members : (prev.members || []),
          });
          const updated = myClasses[idx];
          if (notifyMe && typeof addNotif === 'function') {
            (updated.announcements || []).forEach(a => {
              if (prevAnnouncementIds.has(a.id)) return;
              addNotif({
                id: 'announcement-' + a.id,
                type: 'classroom',
                source: 'classroom',
                icon: 'flag',
                iconBg: 'bg-blue-50',
                iconClass: 'text-blue-600',
                name: updated.name || 'Your space',
                message: a.text ? `New announcement in ${updated.name}: "${a.text.slice(0, 80)}"` : `New announcement in ${updated.name}`,
                classId: updated.id,
              });
            });
            (updated.classwork || []).forEach(w => {
              if (prevClassworkIds.has(w.id)) return;
              addNotif({
                id: 'classwork-' + w.id,
                type: 'classroom',
                source: 'classroom',
                icon: classworkTypeIcon(w.type),
                iconBg: 'bg-blue-50',
                iconClass: 'text-blue-600',
                name: updated.name || 'Your space',
                message: `New ${classworkTypeLabel(w.type).toLowerCase()} in ${updated.name}: "${w.title}"`,
                classId: updated.id,
                workId: w.id,
              });
            });
          }
          if (isTeacherHere && typeof addNotif === 'function') {
            // Surface it on the notice board (the Notifications bell) right at the top, live, the
            // instant the request lands
            (updated.pendingRequests || []).forEach(r => {
              if (prevPendingIds.has(r.userId)) return;
              addNotif({
                id: 'joinrequest-' + updated.id + '-' + r.userId,
                type: 'classroom',
                source: 'classroom',
                icon: 'personPlus',
                iconBg: 'bg-blue-50',
                iconClass: 'text-blue-600',
                name: updated.name || 'Your space',
                message: `${r.name || 'Someone'} wants to join ${updated.name} -- tap to approve`,
                classId: updated.id,
                tab: 'people',
              });
            });
            // Someone left: say so on the notice board, live
            (prev.members || []).forEach(uid => {
              if (!uid || uid === updated.teacherId || (updated.members || []).includes(uid)) return;
              const gone = classStudentProfiles[uid] || (prev.students || []).find(st => st.id === uid) || {};
              addNotif({
                id: 'left-' + updated.id + '-' + uid + '-' + Date.now(),
                type: 'classroom',
                source: 'classroom',
                icon: 'users',
                iconBg: 'bg-gray-100',
                iconClass: 'text-gray-500',
                name: updated.name || 'Your space',
                message: `${gone.name || 'A member'} left ${updated.name}`,
                classId: updated.id,
                tab: 'people',
              });
            });
            // A class with an entrance fee (or an open join policy) lets someone in the moment they
            // pay/join, with no approval step
            (updated.members || []).forEach(uid => {
              if (!uid || uid === updated.teacherId || prevMemberIds.has(uid)) return;
              const profile = classStudentProfiles[uid];
              addNotif({
                id: 'enrolled-' + updated.id + '-' + uid,
                type: 'classroom',
                source: 'classroom',
                icon: 'users',
                iconBg: 'bg-emerald-50',
                iconClass: 'text-emerald-600',
                name: updated.name || 'Your space',
                message: `${(profile && profile.name) || 'A new member'} just ${updated.paymentEnabled ? 'paid the entrance fee and enrolled in' : 'enrolled in'} ${updated.name}`,
                classId: updated.id,
                tab: 'people',
              });
            });
          }
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'classDetail' && currentClassId === row.id) {
            const ov = document.getElementById('overlay');
            const sc = ov && ov.querySelector('.overflow-y-auto');
            const keepTop = sc ? sc.scrollTop : 0;
            if (ov) ov.innerHTML = classDetailHTML();
            const sc2 = ov && ov.querySelector('.overflow-y-auto');
            if (sc2) sc2.scrollTop = keepTop;
          }
          if (typeof currentOverlayKind !== 'undefined' && !currentOverlayKind && typeof currentTab !== 'undefined' && currentTab === 2 && typeof classroomAreaTab !== 'undefined' && classroomAreaTab === 'classes') {
            const studyContentEl = document.getElementById('study-content');
            if (studyContentEl && typeof studyContent === 'function') studyContentEl.innerHTML = studyContent();
          }
        }

        function adoptNewlyJoinedClass(row, meId){
          if (myClasses.some(c => c.id === row.id)) return;
          myClasses.push(classRowToLocal(row, meId));
          try { hydrateClassSubmissions(); } catch (e) {}
          if (typeof addNotif === 'function') {
            addNotif({ id: 'joined-' + row.id, type: 'classroom', source: 'classroom', icon: 'check', iconBg: 'bg-emerald-50', iconClass: 'text-emerald-600',
              name: (row.data && row.data.name) || 'Your space', message: `You're in! Your request to join ${(row.data && row.data.name) || 'the space'} was approved.`, classId: row.id });
          }
          if (typeof currentTab !== 'undefined' && currentTab === 2 && !currentOverlayKind) {
            const studyContentEl = document.getElementById('study-content');
            if (studyContentEl && typeof studyContent === 'function') studyContentEl.innerHTML = studyContent();
            else if (typeof renderStudy === 'function') renderStudy();
          }
          if (typeof callToast === 'function') { try { callToast('Your request was approved. You can open the space now.'); } catch (e) {} }
        }

        function applyRemoteClassDelete(payload){
          const deletedId = payload && payload.old && payload.old.id;
          if (!deletedId) return;
          const gone = myClasses.find(c => c.id === deletedId);
          if (!gone) return;
          const wasTeacher = gone.role === 'teacher';
          myClasses = myClasses.filter(c => c.id !== deletedId);
          queueSaveUserState();
          if (currentClassId === deletedId) {
            const hadOverlay = typeof currentOverlayKind !== 'undefined' && !!currentOverlayKind;
            currentClassId = null;
            if (hadOverlay) closeOverlay();
            openAppAlertModal(payload.selfLeft ? 'You left this space on another device.' : (wasTeacher ? 'This space was deleted.' : 'This space was deleted by its moderator.'));
          } else if (!wasTeacher && typeof callToast === 'function') {
            try { callToast(payload.selfLeft ? ('You left ' + (gone.name || 'a space') + ' on another device.') : ((gone.name || 'A space') + ' was deleted by its moderator.')); } catch (e) {}
          }
          if (typeof currentTab !== 'undefined' && currentTab === 2) {
            const studyContentEl = document.getElementById('study-content');
            if (studyContentEl && typeof studyContent === 'function') studyContentEl.innerHTML = studyContent();
            else if (typeof renderStudy === 'function') renderStudy();
          }
        }

        const CLASSES_TABLE = 'classes';

        const CLASS_FEE_CURRENCY_SYMBOLS = { GHS: '₵', NGN: '₦', USD: '$', ZAR: 'R', KES: 'KSh' };
        function classFeeLabel(cls){
          if (!cls || !cls.paymentEnabled || !(cls.paymentAmount > 0)) return '';
          const currency = cls.paymentCurrency || 'GHS';
          const symbol = CLASS_FEE_CURRENCY_SYMBOLS[currency] || (currency + ' ');
          return `${symbol}${cls.paymentAmount}`;
        }

        function classRowToLocal(row, myUserId){
          const data = row.data || {};
          return Object.assign({
            announcements: [],
            classwork: [],
            lectures: [],
            students: [],
            coTeachers: [],
            notificationsEnabled: true,
            photo: null,
            joinPolicy: 'open',
            paymentEnabled: false,
            paymentAmount: 0,
            paymentCurrency: 'GHS',
            pendingRequests: [],
          }, data, {
            id: row.id,
            code: row.code,
            teacherId: row.teacher_id,
            role: row.teacher_id === myUserId ? 'teacher' : 'student',
            members: Array.isArray(row.members) ? row.members : [],
            announcements: Array.isArray(data.announcements) ? data.announcements : [],
            classwork: Array.isArray(data.classwork) ? data.classwork : [],
            lectures: Array.isArray(data.lectures) ? data.lectures : [],
            students: Array.isArray(data.students) ? data.students : [],
            coTeachers: Array.isArray(data.coTeachers) ? data.coTeachers : [],
            pendingRequests: Array.isArray(data.pendingRequests) ? data.pendingRequests : [],
          });
        }

        async function claimPendingClassInvites(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { error } = await sb.rpc('claim_class_invites');
            if (error) {
              // A 404/"function not found" here means the claim_class_invites() RPC hasn't been created
              // in Supabase yet
              console.warn('claim_class_invites RPC failed (see supabase-fixes.sql):', error);
            }
          } catch (e) { console.warn('claim_class_invites RPC threw an error:', e); }
        }

        async function loadMyClasses(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            await claimPendingClassInvites();
            const { data, error } = await sb.from(CLASSES_TABLE).select('*');
            if (error || !data) return;
            myClasses = data.map(row => classRowToLocal(row, me.id));
            await hydrateClassSubmissions();
          } catch (e) {  }
        }

        // Submissions and grades live in the class_submissions table (row-level security: a
        // student only receives their own rows, the teacher receives the whole class)
        async function hydrateClassSubmissions(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data, error } = await sb.from('class_submissions').select('*');
            if (error || !data) return;
            myClasses.forEach(cls => (cls.classwork || []).forEach(w => { w.submissions = {}; w.quizSubmissions = {}; }));
            data.forEach(r => {
              const cls = myClasses.find(c => c.id === r.class_id);
              const w = cls && (cls.classwork || []).find(x => x.id === r.work_id);
              if (!w) return;
              if (r.kind === 'quiz') {
                w.quizSubmissions[r.student_id] = { answers: r.answers || [], total: r.total, autoScore: r.auto_score, submittedAt: r.submitted_at, remark: r.remark || '' };
              } else {
                w.submissions[r.student_id] = { text: r.text_answer || '', submittedAt: r.submitted_at, score: r.score, remark: r.remark || '', graded: !!r.graded };
              }
            });
          } catch (e) {  }
        }
        // Small helper: call a submission RPC
        async function classSubmissionRpc(fn, args){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.rpc(fn, args);
            if (error) throw error;
            return true;
          } catch (e) {
            console.warn(fn + ' failed:', e);
            if (typeof openAppAlertModal === 'function') openAppAlertModal('That could not be saved. Please try again.');
            await hydrateClassSubmissions();
            const ov = document.getElementById('overlay');
            if (ov && typeof classworkDetailHTML === 'function') ov.innerHTML = classworkDetailHTML();
            return false;
          }
        }

        const classSaveTimers = {};
        function queueSaveClassRemote(cls){
          if (!cls || !cls.id) return;
          if (cls.virtualCourseId) {
            const vc = allCourses.find(x => x.id === cls.virtualCourseId);
            if (vc) { if (classSaveTimers[cls.id]) clearTimeout(classSaveTimers[cls.id]); classSaveTimers[cls.id] = setTimeout(() => postCourseInsertRemote(vc), 600); }
            return;
          }
          if (classSaveTimers[cls.id]) clearTimeout(classSaveTimers[cls.id]);
          classSaveTimers[cls.id] = setTimeout(() => saveClassRemoteNow(cls), 800);
        }
        async function saveClassRemoteNow(cls){
          const sb = getSupabaseClient();
          if (!sb) return;
          const { id, code, teacherId, role, ...data } = cls;
          // Submissions/grades are stored separately (class_submissions)
          if (Array.isArray(data.classwork)) data.classwork = data.classwork.map(w => { const { submissions, quizSubmissions, ...rest } = w; return rest; });
          try {
            await sb.from(CLASSES_TABLE).update({ data, updated_at: new Date().toISOString() }).eq('id', cls.id);
          } catch (e) { console.warn('Saving space failed (will retry on next change):', e); }
        }
        let myClasses = []; 
        let currentClassId = null;
        let classDetailTab = 'stream'; 
        let classDetailMenuOpen = false;
        let inviteEmailsDraft = '';
        let inviteUserSelected = new Map();
        let inviteUserResults = [];
        let inviteUserTimer = null;
        let joinClassBtnBusy = false;
        function setJoinClassBtnBusy(busy){
          joinClassBtnBusy = busy;
          const btn = document.getElementById('join-class-btn');
          if (!btn) return;
          btn.disabled = busy;
          btn.style.opacity = busy ? '0.7' : '';
          btn.innerHTML = busy ? classActionBtnSpinnerHTML('#ffffff', 'Joining...') : 'Join Space';
        }

        // ---- Join/Create classroom flow ----
        function openJoinClassroom(){
          openOverlay('joinClassroom');
        }

        // Draft for the two class-creation options below: who can join (everyone vs. teacher-
        // approved), and
        let newClassDraft = { joinPolicy: 'open', paymentEnabled: false, paymentAmount: '', paymentCurrency: 'GHS' };
        function resetNewClassDraft(){
          newClassDraft = { joinPolicy: 'open', paymentEnabled: false, paymentAmount: '', paymentCurrency: 'GHS' };
        }
        // One "Entrance" choice instead of two separate sections
        function newClassEntranceMode(){
          const d = newClassDraft;
          if (d.paymentEnabled) return 'paid';
          return d.joinPolicy === 'approved' ? 'approved' : 'free';
        }
        function setNewClassEntrance(mode){
          if (mode === 'paid' && !canCurrentUserSellPaid()) return;
          newClassDraft.paymentEnabled = (mode === 'paid');
          newClassDraft.joinPolicy = (mode === 'approved') ? 'approved' : 'open';
          const el = document.getElementById('create-class-entrance');
          if (el) el.outerHTML = newClassEntranceHTML();
        }
        function updateNewClassPaymentField(field, value){
          newClassDraft[field] = value;
        }

        function newClassEntranceHTML(){
          const d = newClassDraft;
          const mode = newClassEntranceMode();
          const options = [
            { key:'free', label:'Anyone', icon:'users' },
            { key:'approved', label:'Approval', icon:'shield' },
          ];
          if (canCurrentUserSellPaid()) options.push({ key:'paid', label:'Paid', icon:'phoneMoneyOutline' });
          return `
            <div id="create-class-entrance" class="mb-5">
              <label class="text-xs font-semibold text-gray-500 mb-2 block">Who can join</label>
              <div class="auth-intent-row" style="padding:4px 2px 8px;max-width:100%;box-sizing:border-box;">
                ${options.map(o => `<button type="button" aria-pressed="${mode===o.key}" onclick="setNewClassEntrance('${o.key}')" class="auth-intent-chip ${mode===o.key ? 'on' : ''}"><span>${o.label}</span></button>`).join('')}
              </div>
              ${mode !== 'paid' ? `<div class="text-xs text-gray-400">${mode === 'approved' ? 'You approve each person before they join.' : 'Anyone can join straight away.'}</div>` : ''}
              ${mode === 'paid' ? `
                <div class="flex gap-2 mt-3" style="width:100%;max-width:100%;box-sizing:border-box;">
                  <input type="number" min="1" step="1" oninput="updateNewClassPaymentField('paymentAmount', this.value)" value="${escapeHtml(d.paymentAmount)}" placeholder="Amount" class="flex-1 bg-gray-100 rounded-2xl px-4 py-3 text-sm" style="min-width:0;width:0;box-sizing:border-box;">
                  <select onchange="updateNewClassPaymentField('paymentCurrency', this.value)" class="bg-gray-100 rounded-2xl px-3 py-3 text-sm" style="flex:0 0 96px;width:96px;min-width:0;box-sizing:border-box;">
                    ${['GHS','NGN','USD','ZAR','KES'].map(c => `<option value="${c}" ${d.paymentCurrency===c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </div>
                <div class="text-xs text-gray-400 mt-2">Members pay this online before they get access.</div>
              ` : ''}
            </div>`;
        }

        function openCreateClassroom(){
          resetNewClassDraft();
          openOverlay('createClassroom');
        }

        function generateClassCode(){
          const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          let code = '';
          for (let i = 0; i < 7; i++) code += chars[Math.floor(Math.random() * chars.length)];
          return code;
        }

        function copyClassCode(code, btn){
          const done = () => { if (btn) stitchCopied(btn); else openAppAlertModal('Code copied'); };
          const legacyCopy = () => {
            try {
              const textarea = document.createElement('textarea');
              textarea.value = code;
              textarea.style.position = 'fixed';
              textarea.style.opacity = '0';
              document.body.appendChild(textarea);
              textarea.focus();
              textarea.select();
              document.execCommand('copy');
              document.body.removeChild(textarea);
              done();
            } catch (err) {
              openAppAlertModal('Space code: ' + code);
            }
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(done).catch(legacyCopy);
          } else {
            legacyCopy();
          }
        }

        function joinClassroomHTML(){
          return `
            <div class="p-4 flex-1 overflow-y-auto">
<div style="margin:-1rem -1rem 0;">
            <div class="w-full px-5 pb-3 relative" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center justify-between">
                <button onclick="closeOverlay()" class="w-8 h-8 flex items-center justify-center flex-shrink-0" style="color:${NAVY};">${IconBold('back','w-5 h-5')}</button>
                <h1 class="text-base font-semibold text-[${NAVY}] font-display truncate" style="margin-left:auto;margin-right:auto;text-align:center;max-width:60%;">Join a Space</h1>
                <button onclick="toggleJoinClassMenu()" class="hdr-circ" style="color:${NAVY};">${Icon('menuDrop','w-6 h-6')}</button>
              </div>
              ${joinClassMenuOpen ? joinClassDropdownMenu() : ''}
            </div>
</div>
              <div style="height:20px;"></div>
              <div class="text-sm font-semibold text-gray-700 mb-3">You're currently signed in as</div>
              <div class="flex items-center gap-3 mb-6">
                <span class="w-11 h-11 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${avatarMediaHTML(profileData.photo, 'user', 'w-6 h-6')}</span>
                <div class="min-w-0">
                  <div class="font-semibold text-sm text-[${NAVY}] truncate">${escapeHtml(profileData.name || 'You')}</div>
                  <div class="text-xs text-gray-500 truncate">${escapeHtml((typeof currentUserEmail !== 'undefined' && currentUserEmail) || '')}</div>
                </div>
              </div>
              <div class="text-sm text-gray-500 mb-5">Ask a moderator or fellow member for the space code, then enter it here.</div>
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Space Code</label>
              <input type="text" id="join-code-input" placeholder="e.g. ECN4821" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-2 tracking-widest uppercase">
              <div class="text-xs text-gray-400 mb-5 leading-relaxed">Use a space code with 6-8 letters or numbers, and no spaces or symbols.</div>
              <button id="join-class-btn" onclick="submitJoinClassroom()" ${joinClassBtnBusy ? 'disabled' : ''} class="pill-cta w-full inline-flex items-center justify-center gap-2 text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);padding:0.85rem 1.1rem;color:#ffffff;${joinClassBtnBusy ? 'opacity:0.7;' : ''}">${joinClassBtnBusy ? classActionBtnSpinnerHTML('#ffffff', 'Joining...') : 'Join Space'}</button>
            </div>`;
        }

        function createClassroomHTML(){
          return `
           <div class="flex-1 overflow-y-auto">
            <div class="w-full px-5 pb-3 relative" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center justify-between">
                <button onclick="closeOverlay()" class="w-8 h-8 flex items-center justify-center flex-shrink-0" style="color:${NAVY};">${IconBold('back','w-5 h-5')}</button>
                <h1 class="text-base font-semibold text-[${NAVY}] font-display truncate" style="margin-left:auto;margin-right:auto;text-align:center;max-width:60%;">Create a Space</h1>
                <button onclick="toggleCreateClassMenu()" class="hdr-circ" style="color:${NAVY};">${Icon('menuDrop','w-6 h-6')}</button>
              </div>
              ${createClassMenuOpen ? createClassDropdownMenu() : ''}
            </div>
            <div class="p-4" style="padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 64px);">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Space Name (required)</label>
              <input type="text" id="create-name-input" placeholder="e.g. Macro I - Section B" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-4">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Section</label>
              <input type="text" id="create-section-input" placeholder="e.g. Section B" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-4">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Subject</label>
              <input type="text" id="create-subject-input" placeholder="e.g. Biology" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-4">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Description (optional)</label>
              <textarea id="create-description-input" rows="3" placeholder="What's this space about?" class="border border-gray-200 w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-5 resize-none"></textarea>
              ${newClassEntranceHTML()}
              <button onclick="submitCreateClassroom()" class="pill-cta w-full inline-flex items-center justify-center gap-2 text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);padding:0.85rem 1.1rem;color:#ffffff;">Create Space</button>
            </div>
           </div>`;
        }

        let classActionLoadToken = 0;

        // ---- Class action loading/result animation ----
        function classActionBtnSpinnerHTML(color, label){
          const track = color === '#ffffff' ? 'rgba(255,255,255,0.35)' : 'rgba(10,37,64,0.22)';
          const spinner = `<span style="display:inline-block;width:18px;height:18px;border-radius:9999px;border:2.5px solid ${track};border-top-color:${color};animation:classroom-spin .7s linear infinite;"></span>`;
          return `<span style="display:inline-flex;align-items:center;gap:8px;">${spinner}${label ? `<span>${escapeHtml(label)}</span>` : ''}</span>`;
        }

        let classSkeletonRole = 'teacher';
        function classDetailSkeletonMarkup(text){
          // Mirrors the real space page (workspace.js, classDetailHTML dashboard tab) on phone AND desktop:
          // header (crumb, back, centred title, messages, bell), white hero card (badge, name, members, code; on desktop the
          // wide strip with the "About this space" block in the middle), Dashboard / Lectures / Tasks / Messages / Announcements /
          // People pills (the stylesheet hides the ones a phone does not show), 2-column grid of tiles with their icon,
          // and the floating stream button (phone only). Grey only, no colours.
          const desk = !!(window.matchMedia && window.matchMedia('(min-width:1100px)').matches);
          const sk = (w, h, extra) => `<span class="sk" style="display:block;width:${w};height:${h}px;${extra || ''}"></span>`;
          const pill = (w, on, cls) => `<span class="filter-pill flex-shrink-0 ${cls || ''} ${on ? 'on' : ''}" style="pointer-events:none;border-radius:18px;"><span class="sk" style="width:${w}px;height:16px;"></span></span>`;
          // Teachers get two-line descriptions on most tiles; students get shorter ones on Lectures, Tasks and Resources.
          // On desktop the tiles are wide, so every description fits on one line (as on the real page).
          const isTeacher = text === 'Creating space' ? true : text === 'Adding you to space' ? false : classSkeletonRole !== 'student';
          const tile = (lines0) => {
            const lines = desk ? Math.min(lines0, 1) : lines0;
            return `
            <div class="ws-res" style="pointer-events:none;">
              <span class="ic">${sk('24px', 24, 'border-radius:7px;')}</span>
              <span class="t">
                ${sk(desk ? '34%' : '62%', 18, 'margin-bottom:' + (lines ? '10px' : '0') + ';')}
                ${lines >= 1 ? sk(desk ? '58%' : (lines === 1 ? '70%' : '92%'), 12, 'margin-bottom:' + (lines === 2 ? '6px' : '0') + ';') : ''}
                ${lines === 2 ? sk('58%', 12) : ''}
              </span>
            </div>`;
          };
          const tileLines = isTeacher ? [2, 2, 2, 2, 2, 1] : [1, 1, 2, 1, 1, 1];
          return `
            <div id="class-action-loading-overlay" class="classroom-slide-cover" aria-busy="true" aria-label="Preparing space" style="overflow:hidden;">
              <div class="px-5" style="padding-top:0;">
                <div class="ws-hdr ws-hdr-s ws-hdr-msgb" style="position:relative !important;">
                  <div class="ws-crumb"><span class="sk" style="width:72px;height:14px;"></span><i>|</i><span class="sk" style="width:58px;height:14px;"></span><i>|</i><span class="sk" style="width:120px;height:14px;"></span></div>
                  <span class="ws-circ" aria-hidden="true" style="visibility:hidden;"></span>
                  <div class="ws-hdr-t" style="display:flex;justify-content:center;"><span class="sk" style="width:${desk ? 190 : 150}px;height:${desk ? 26 : 20}px;"></span></div>
                  <div class="ws-hdr-r" aria-hidden="true" style="visibility:hidden;">
                    <span class="ws-circ"></span>
                    <span class="ws-circ"></span>
                  </div>
                </div>
                <div class="ws-hero" style="border-radius:26px;">
                  <span class="sk" style="position:absolute;top:14px;left:14px;width:96px;height:24px;border-radius:9999px;"></span>
                  ${sk('46%', 18, 'border-radius:8px;position:relative;')}
                  ${sk('30%', 13, 'border-radius:8px;position:relative;margin-top:10px;')}
                  <div class="ws-desc" style="pointer-events:none;">
                    ${sk('92px', 10, 'border-radius:6px;margin-bottom:8px;')}
                    ${sk('92%', 12, 'border-radius:6px;margin-bottom:6px;')}
                    ${sk('64%', 12, 'border-radius:6px;')}
                  </div>
                  <span class="ws-code" style="pointer-events:none;">${sk('120px', 16, 'border-radius:6px;')}</span>
                </div>
                <div style="height:16px;"></div>
                <div class="ws-tabs" style="justify-content:center;overflow-x:hidden;">${pill(75, true)}${pill(61, false)}${pill(40, false)}${pill(66, false, 'ws-tab-msg')}${pill(104, false, 'ws-tab-stream')}${pill(48, false, 'ws-tab-people')}</div>
                <div class="ws-grid" style="margin-top:4px;">
                  ${tileLines.map(tile).join('')}
                </div>
              </div>
              ${desk ? '' : '<div class="sk ws-sk-fab" style="position:absolute;right:1.25rem;bottom:calc(1.25rem + env(safe-area-inset-bottom, 0px));width:2.5rem;height:2.5rem;border-radius:16px;"></div>'}
            </div>`;
        }

        function classActionLoadingMarkup(text, iconName){
          if (['Preparing space','Creating space','Adding you to space'].includes(text)) return classDetailSkeletonMarkup(text);
          return `
            <div id="class-action-loading-overlay" class="classroom-slide-cover flex flex-col items-center justify-center">
              <div style="position:relative;width:84px;height:84px;">
                <div style="position:absolute;inset:0;border-radius:9999px;background:conic-gradient(from 90deg, ${NAVY}, ${ROYAL} 45%, rgba(10,37,64,0.12) 45%, rgba(10,37,64,0.12) 100%);-webkit-mask:radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));mask:radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));animation:classroom-spin 0.9s linear infinite;"></div>
                <div style="position:absolute;inset:10px;background:#ffffff;border-radius:9999px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(10,37,64,0.18);">
                  ${gradIcon(Icon(iconName || 'users','w-8 h-8'))}
                </div>
              </div>
              <div class="mt-4 text-sm font-semibold text-gray-500 font-display" id="class-action-loading-text">${text}</div>
            </div>`;
        }

        function runClassActionLoading(text, iconName, onDone){
          const myToken = ++classActionLoadToken;
          const ov = document.getElementById('overlay');
          if (!ov) { onDone(); return; }
          ov.classList.remove('hidden');
          ov.style.top = OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = classActionLoadingMarkup(text, iconName);

          let dots = 0;
          const dotTimer = setInterval(() => {
            const el = document.getElementById('class-action-loading-text');
            if (!el || myToken !== classActionLoadToken) { clearInterval(dotTimer); return; }
            dots = (dots + 1) % 4;
            el.textContent = text + '.'.repeat(dots);
          }, 350);

          const CLASS_ACTION_LOAD_MS = 1600;
          setTimeout(async () => {
            clearInterval(dotTimer);
            if (myToken !== classActionLoadToken) return;
            try {
              await onDone();
            } catch (err) {
              window.reportError && window.reportError(err, { call: 'runClassActionLoading:onDone' });
              if (myToken !== classActionLoadToken) return;
              closeOverlay();
              openAppAlertModal((err && err.message) || "Something went wrong loading that space. Please try again.");
              return;
            }
            if (myToken !== classActionLoadToken) return;
            revealClassActionResult(myToken, text, iconName);
          }, CLASS_ACTION_LOAD_MS);
        }

        function revealClassActionResult(token, text, iconName){
          if (token !== classActionLoadToken) return;
          const ov = document.getElementById('overlay');
          if (!ov) return;
          ov.insertAdjacentHTML('afterbegin', classActionLoadingMarkup(text, iconName));
          const overlay = document.getElementById('class-action-loading-overlay');
          if (!overlay) return;

          void overlay.offsetWidth;
          requestAnimationFrame(() => {
            overlay.classList.add('slide-out');
          });

          const finishReveal = () => overlay.remove();
          overlay.addEventListener('transitionend', finishReveal, { once: true });
          setTimeout(finishReveal, 700);
        }

        async function submitJoinClassroom(){
          if (joinClassBtnBusy) return;
          const code = document.getElementById('join-code-input').value.trim().toUpperCase();
          if (!code) { openAppAlertModal('Enter a space code to join'); return; }
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal('Sign-in backend is not configured yet -- spaces can\'t be joined.'); return; }
          setJoinClassBtnBusy(true);
          let userRes, me;
          try {
            ({ data: userRes } = await sb.auth.getUser());
            me = userRes && userRes.user;
          } catch (e) { me = null; }
          if (!me) { setJoinClassBtnBusy(false); openAppAlertModal('Please sign in again to join a space.'); return; }
          let result, error;
          try {
            ({ data: result, error } = await sb.rpc('join_class_by_code', {
              p_code: code,
              p_name: profileData.name || '',
              p_username: profileData.username || '',
              p_photo: profileData.photo || null,
            }));
          } catch (e) { error = e; }
          if (Array.isArray(result)) result = result[0];
          if (error || !result) { setJoinClassBtnBusy(false); openAppAlertModal("We couldn't find that space. Check the code and try again."); return; }

          if (result.status === 'not_found') { setJoinClassBtnBusy(false); openAppAlertModal("We couldn't find that space. Check the code and try again."); return; }
          if (result.status === 'pending') { setJoinClassBtnBusy(false); openAppAlertModal("Request sent -- the moderator needs to approve you before you can enter this space."); return; }
          if (result.status === 'payment_required') {
            setJoinClassBtnBusy(false);
            pendingClassPaymentCode = code;
            openClassPaymentConfirm(result);
            return;
          }
          if (result.status === 'joined' || result.status === 'already_member') {
            setJoinClassBtnBusy(false);
            const found = classRowToLocal(result.class, me.id);
            const existingIdx = myClasses.findIndex(c => c.id === found.id);
            if (existingIdx !== -1) myClasses[existingIdx] = found; else myClasses.push(found);
            runClassActionLoading('Adding you to space', 'users', async () => {
              // The RPC's row is enough to open the class now, but Postgres may not let us SELECT it yet
              // as a new member. Retry the fetch a moment later.
              try {
                const sbRefetch = getSupabaseClient();
                if (sbRefetch) {
                  const { data: freshRow, error: refetchError } = await sbRefetch.from(CLASSES_TABLE).select('*').eq('id', found.id).single();
                  if (!refetchError && freshRow) {
                    const fresh = classRowToLocal(freshRow, me.id);
                    const idx = myClasses.findIndex(c => c.id === fresh.id);
                    if (idx !== -1) myClasses[idx] = fresh; else myClasses.push(fresh);
                  }
                }
              } catch (e) { console.warn('Refetching newly-joined space failed (falling back to RPC snapshot):', e); }
              // This already played the class's one-time "getting it ready" animation, so opening it
              // again later this session shouldn't repeat it
              if (typeof preparedClassIds !== 'undefined') preparedClassIds.add(found.id);
              openClassDetail(found.id);
            });
            return;
          }
          setJoinClassBtnBusy(false);
          openAppAlertModal("Something went wrong joining that space. Please try again.");
        }

        // ---- Paid class entrance (Paystack) ----
        let classPaymentBusy = false;
        const CLASS_PAYMENT_PENDING_KEY = 'stitchPendingClassPayment';
        const CLASS_PAYMENT_QUICK_ATTEMPTS = 6;
        const CLASS_PAYMENT_SLOW_CYCLES = 8;
        const CLASS_PAYMENT_SLOW_DELAY_MS = 20000;
        const CLASS_PAYMENT_PENDING_MAX_AGE_MS = 48 * 60 * 60 * 1000;

        function persistPendingClassPayment(reference, classId, className){
          try {
            localStorage.setItem(CLASS_PAYMENT_PENDING_KEY, JSON.stringify({ reference, classId, className, savedAt: Date.now() }));
          } catch (e) { /* best-effort -- worst case we just lose background-resume on reload */ }
        }
        function clearPendingClassPayment(reference){
          try {
            const raw = localStorage.getItem(CLASS_PAYMENT_PENDING_KEY);
            if (!raw) return;
            const pending = JSON.parse(raw);
            if (!reference || pending.reference === reference) localStorage.removeItem(CLASS_PAYMENT_PENDING_KEY);
          } catch (e) { try { localStorage.removeItem(CLASS_PAYMENT_PENDING_KEY); } catch (e2) {} }
        }
        // Resumes a payment that never got confirmed before the tab closed/reloaded
        function resumePendingClassPaymentIfAny(){
          let pending;
          try { pending = JSON.parse(localStorage.getItem(CLASS_PAYMENT_PENDING_KEY) || 'null'); } catch (e) { pending = null; }
          if (!pending || !pending.reference || !pending.classId) return;
          if (Date.now() - (pending.savedAt || 0) > CLASS_PAYMENT_PENDING_MAX_AGE_MS) { clearPendingClassPayment(pending.reference); return; }
          // Give auth/session restore a moment before the first attempt.
          setTimeout(() => verifyClassPayment(pending.reference, pending.classId, 1, { silent: true, className: pending.className }), 3000);
        }

        // ---- Paid-class entrance confirmation (shown before Paystack ever opens) ----
        let pendingClassPayment = null;
        let pendingClassPaymentCode = '';
        function openClassPaymentConfirm(result){
          const cls = result.class || {};
          // The join_class_by_code RPC's payment_required payload only carries what it needs to show
          // a fee (name/amount/photo)
          const cached = myClasses.find(c => c.id === result.classId) || {};
          pendingClassPayment = {
            code: pendingClassPaymentCode,
            classId: result.classId,
            className: cached.name || result.className || cls.name || 'This space',
            amount: result.amount,
            currency: result.currency || cached.paymentCurrency || cls.paymentCurrency || 'GHS',
            section: cached.section || cls.section || result.section || '',
            subject: cached.subject || cls.subject || result.subject || '',
            photo: cached.photo || cls.photo || result.photo || null,
            description: cached.description || cls.description || result.description || '',
            colorIndex: (typeof cached.colorIndex === 'number') ? cached.colorIndex : ((typeof cls.colorIndex === 'number') ? cls.colorIndex : ((typeof result.colorIndex === 'number') ? result.colorIndex : 0)),
            motifIndex: (typeof cached.motifIndex === 'number') ? cached.motifIndex : ((typeof cls.motifIndex === 'number') ? cls.motifIndex : ((typeof result.motifIndex === 'number') ? result.motifIndex : 0)),
          };
          openOverlayFrom('joinClassroom', 'classPaymentConfirm');
        }
        function classPaymentFeeLabel(p){
          const symbol = CLASS_FEE_CURRENCY_SYMBOLS[p.currency] || (p.currency + ' ');
          return `${symbol}${p.amount}`;
        }
        function classPaymentConfirmHTML(){
          const p = pendingClassPayment;
          if (!p) { setTimeout(overlayGoBack, 0); return '<div class="flex-1"></div>'; }
          const bg = '';
          return `
            ${bg}
            <div class="p-4 flex-1 overflow-y-auto flex flex-col">
<div style="margin:-1rem -1rem 0;">
            <div class="w-full px-5 pb-3 relative flex-shrink-0" style="padding-top:var(--top-safe-pad);">
              <div class="flex items-center justify-between">
                <button onclick="cancelClassPaymentConfirm()" class="w-8 h-8 flex items-center justify-center flex-shrink-0" style="color:${NAVY};">${IconBold('back','w-5 h-5')}</button>
                <h1 class="text-base font-semibold text-[${NAVY}] font-display truncate" style="text-align:left;max-width:80%;">Entrance Fee</h1>
              </div>
            </div>
</div>
              <div class="class-color-card rounded-3xl p-5 text-white relative overflow-hidden mb-5" style="${p.photo ? `background-image:linear-gradient(rgba(10,37,64,0.45),rgba(10,37,64,0.45)),url('${p.photo}');background-size:cover;background-position:center;` : classCardBackgroundStyle(p)}min-height:104px;">
                ${p.photo ? '' : `<svg viewBox="0 0 300 100" preserveAspectRatio="none" class="absolute inset-0 w-full h-full" style="opacity:0.16;">${classCardMotifs[(p.motifIndex || 0) % classCardMotifs.length]}</svg>`}
                <div class="text-xl font-bold font-display mb-1 truncate pr-4 relative">${escapeHtml(p.className)}</div>
                <div class="flex items-center justify-between gap-3 relative">
                  <div class="text-sm text-white/85 truncate">${(p.section || p.subject) ? escapeHtml(p.section || p.subject) : ''}</div>
                  <div class="text-sm font-bold text-white/95 flex-shrink-0">${classPaymentFeeLabel(p)}</div>
                </div>
              </div>
              ${p.description ? `<div class="bg-gray-50 border border-gray-100 rounded-2xl p-4 mb-6"><div class="text-sm text-gray-600 leading-relaxed">${escapeHtml(p.description)}</div></div>` : ''}
              <div class="mt-auto flex flex-col gap-2">
                <div class="text-sm text-gray-500 text-center mb-1">This space charges a one-time entrance fee before you can join</div>
                <button id="confirm-class-payment-btn" onclick="confirmClassPayment()" class="w-full font-semibold py-3 rounded-2xl text-white flex items-center justify-center" style="background:${NAVY};">Continue to Pay ${classPaymentFeeLabel(p)}</button>
                <button onclick="cancelClassPaymentConfirm()" class="w-full font-semibold py-3 rounded-2xl text-gray-500 bg-gray-100">Cancel</button>
                <button onclick="openReportClass('class','${escapeForJsAttr(p.classId)}','${escapeForJsAttr(p.className)}')" class="text-[11px] font-semibold text-gray-400 mt-2 inline-flex items-center justify-center gap-1">${Icon('flag','w-3 h-3')} Report this space</button>
              </div>
            </div>`;
        }
        function resetClassPaymentConfirmBtn(){
          const btn = document.getElementById('confirm-class-payment-btn');
          if (!btn || !pendingClassPayment) return;
          btn.disabled = false;
          btn.style.opacity = '';
          btn.innerHTML = 'Continue to Pay ' + classPaymentFeeLabel(pendingClassPayment);
        }
        // Asks the database for the class's price again (same RPC the code entry used)
        async function fetchClassPriceFromDatabase(p){
          if (!p.code) return { ok: true, amount: p.amount, currency: p.currency };
          const sb = getSupabaseClient();
          if (!sb) return { ok: false };
          try {
            let { data: r, error } = await sb.rpc('join_class_by_code', { p_code: p.code, p_name: profileData.name || '', p_username: profileData.username || '', p_photo: profileData.photo || null });
            if (Array.isArray(r)) r = r[0];
            if (error || !r) return { ok: false };
            if (r.status !== 'payment_required') return { ok: true, notRequired: true, status: r.status };
            return { ok: true, amount: r.amount, currency: r.currency || p.currency };
          } catch (e) { return { ok: false }; }
        }
        async function confirmClassPayment(){
          if (!pendingClassPayment || classPaymentBusy) return;
          const p = pendingClassPayment;
          if (!p.amount || p.amount <= 0) {
            openAppAlertModal("This space's entrance fee isn't set up correctly. Please contact the moderator.", 'Payment unavailable');
            return;
          }
          const btn = document.getElementById('confirm-class-payment-btn');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.75'; btn.innerHTML = classActionBtnSpinnerHTML('#ffffff', 'Processing...'); }
          const fresh = await fetchClassPriceFromDatabase(p);
          if (pendingClassPayment !== p) return;
          if (!fresh.ok) {
            resetClassPaymentConfirmBtn();
            openAppAlertModal("We couldn't check the price just now. Check your connection and try again.", 'Payment unavailable');
            return;
          }
          if (fresh.notRequired) {
            pendingClassPayment = null;
            overlayGoBack();
            openAppAlertModal(fresh.status === 'pending' ? 'Your request is with the moderator.' : 'This space no longer needs payment from you.', 'Entrance Fee');
            return;
          }
          if (Number(fresh.amount) !== Number(p.amount) || fresh.currency !== p.currency) {
            p.amount = fresh.amount; p.currency = fresh.currency;
            const feeEl = document.getElementById('confirm-class-payment-btn');
            if (feeEl) { feeEl.disabled = false; feeEl.style.opacity = ''; }
            openClassPaymentConfirmRefresh();
            openAppAlertModal(`The price is now ${classPaymentFeeLabel(p)}. Check it, then tap Continue to Pay.`, 'Price updated');
            return;
          }
          // Only the class id goes forward. The amount is the one just read from the database.
          startClassPayment(p.classId, p.className);
        }
        function openClassPaymentConfirmRefresh(){
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'classPaymentConfirm') ov.innerHTML = classPaymentConfirmHTML();
        }
        function cancelClassPaymentConfirm(){
          pendingClassPayment = null;
          overlayGoBack();
        }

        // Takes only the class id
        function startClassPayment(classId, className){
          if (classPaymentBusy) return;
          const p = pendingClassPayment;
          const amount = p && p.classId === classId ? Number(p.amount) : 0;
          const currency = p && p.currency;
          if (!amount || amount <= 0) {
            openAppAlertModal("This space's entrance fee isn't set up correctly. Please contact the moderator.", 'Payment unavailable');
            resetClassPaymentConfirmBtn();
            return;
          }
          classPaymentBusy = true;
          const subunitAmount = Math.round(amount * 100);
          loadPaystackScript().then(() => {
            const reference = 'stitch_class_' + classId + '_' + Date.now();
            const handler = window.PaystackPop.setup({
              key: PAYSTACK_PUBLIC_KEY,
              email: (typeof currentUserEmail !== 'undefined' && currentUserEmail) || '',
              amount: subunitAmount,
              currency: currency || 'GHS',
              ref: reference,
              metadata: { class_id: classId, user_id: (typeof currentUserId !== 'undefined' && currentUserId) || '' },
              callback: function(response){
                popModalBackHandler(false);
                const ref = response.reference || reference;
                // Saved before the first verify attempt, so if the tab dies the next launch
                // picks up here and the payment doesn't vanish.
                persistPendingClassPayment(ref, classId, className);
                verifyClassPayment(ref, classId);
              },
              onClose: function(){ classPaymentBusy = false; resetClassPaymentConfirmBtn(); },
            });
            pushModalBackHandler(() => { teardownPaystackPopup(false); classPaymentBusy = false; resetClassPaymentConfirmBtn(); });
            handler.openIframe();
          }).catch(() => {
            classPaymentBusy = false;
            resetClassPaymentConfirmBtn();
            openAppAlertModal('Could not load the payment popup. Check your connection and try again.', 'Payment unavailable');
          });
        }

        // opts.silent: true when this is a background/resumed attempt (app just launched, or the
        // person navigated away)
        async function verifyClassPayment(reference, classId, attempt, opts){
          attempt = attempt || 1;
          opts = opts || {};
          const cycle = opts.cycle || 0;
          try {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) throw new Error('NOT_SIGNED_IN');
            const res = await fetch(`${SUPABASE_URL}/functions/v1/bright-function`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + accessToken, 'apikey': SUPABASE_ANON_KEY },
              body: JSON.stringify({ reference, classId }),
            });
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Payment verification failed (' + res.status + ')');
            if (!data.verified) throw new Error('We could not confirm this payment. If you were charged, contact support with reference ' + reference + '.');

            classPaymentBusy = false;
            clearPendingClassPayment(reference);
            const { data: userRes } = await getSupabaseClient().auth.getUser();
            const me = userRes && userRes.user;
            const found = classRowToLocal(data.class, me.id);
            const existingIdx = myClasses.findIndex(c => c.id === found.id);
            if (existingIdx !== -1) myClasses[existingIdx] = found; else myClasses.push(found);
            if (typeof preparedClassIds !== 'undefined') preparedClassIds.add(found.id);
            if (opts.silent) {
              // The person isn't sitting in a loading screen waiting for this
              openAppAlertModal(`You're in! ${found.name || opts.className || 'The space'} has been added to your spaces.`, 'Payment confirmed');
              if (typeof renderApp === 'function') { try { renderApp(); } catch (e) {} }
            } else {
              runClassActionLoading('Adding you to space', 'users', () => { openClassDetail(found.id); });
            }
          } catch (err) {
            // A bare "Failed to fetch" (or not being able to read a session yet, right after launch)
            // means the request never really got a chance to succeed or fail
            const isNetworkError = ((err instanceof TypeError) && /failed to fetch/i.test(err.message || '')) || err.message === 'NOT_SIGNED_IN';
            if (isNetworkError && attempt < CLASS_PAYMENT_QUICK_ATTEMPTS) {
              setTimeout(() => verifyClassPayment(reference, classId, attempt + 1, opts), Math.min(1500 * attempt, 8000));
              return;
            }
            if (isNetworkError && cycle < CLASS_PAYMENT_SLOW_CYCLES) {
              // Quick retries didn't land it
              classPaymentBusy = false;
              setTimeout(() => verifyClassPayment(reference, classId, 1, Object.assign({}, opts, { silent: true, cycle: cycle + 1 })), CLASS_PAYMENT_SLOW_DELAY_MS);
              return;
            }
            classPaymentBusy = false;
            window.reportError && window.reportError(err, { call: 'verifyClassPayment', classId, attempt, cycle, silent: !!opts.silent });
            if (isNetworkError) {
              // Exhausted every quiet retry this session
              return;
            }
            // A real, non-network decline (bad reference, actual verification failure)
            clearPendingClassPayment(reference);
            if (!opts.silent) {
              resetClassPaymentConfirmBtn();
              openAppAlertModal(err.message || 'Payment verification failed. Please try again.', 'Payment not confirmed');
            }
          }
        }
        resumePendingClassPaymentIfAny();

        async function submitCreateClassroom(){
          if (!requireCompleteProfile()) return;
          const name = document.getElementById('create-name-input').value.trim();
          const section = document.getElementById('create-section-input').value.trim();
          const subject = document.getElementById('create-subject-input').value.trim();
          const descriptionEl = document.getElementById('create-description-input');
          const description = descriptionEl ? descriptionEl.value.trim() : '';
          if (!name) { openAppAlertModal('Enter a space name'); return; }
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal('Sign-in backend is not configured yet -- spaces can\'t be created.'); return; }
          const { data: userRes } = await sb.auth.getUser();
          const me = userRes && userRes.user;
          if (!me) { openAppAlertModal('Please sign in again to create a space.'); return; }
          const id = 'class-' + Date.now();
          const code = generateClassCode();
          const colorIndex = Math.floor(Math.random() * classCardPalette.length);
          const motifIndex = Math.floor(Math.random() * classCardMotifs.length);
          // Admins can gate a class behind a Paystack entrance fee
          const paymentEnabled = canCurrentUserSellPaid() && !!newClassDraft.paymentEnabled;
          const paymentAmount = paymentEnabled ? Math.round(parseFloat(newClassDraft.paymentAmount) || 0) : 0;
          if (paymentEnabled && paymentAmount <= 0) { openAppAlertModal('Enter a valid entrance fee amount.'); return; }
          const classData = {
            name, section, subject, description, students: [], coTeachers: [], announcements: [], classwork: [], lectures: [], photo: null, notificationsEnabled: true, colorIndex, motifIndex,
            joinPolicy: newClassDraft.joinPolicy === 'approved' ? 'approved' : 'open',
            paymentEnabled,
            paymentAmount,
            paymentCurrency: newClassDraft.paymentCurrency || 'GHS',
            pendingRequests: [],
          };
          runClassActionLoading('Creating space', 'plus', async () => {
            const { error } = await sb.from(CLASSES_TABLE).insert({ id, code, teacher_id: me.id, members: [], data: classData });
            if (error) {
              console.error('Create space error:', error);
              closeOverlay();
              openAppAlertModal("Couldn't create the space -- try again.");
              return;
            }
            myClasses.push(Object.assign({}, classData, { id, code, teacherId: me.id, role: 'teacher' }));
            if (typeof preparedClassIds !== 'undefined') preparedClassIds.add(id);
            openClassDetail(id);
          });
        }

        // ---- Class detail screen (tabs, dashboard) ----
        function classTeacherDisplayName(cls){
          if (cls && cls.role === 'teacher') return (profileData.name || '').trim() || 'You';
          const cached = cls && classTeacherProfiles[cls.teacherId];
          if (cached && cached.name) return cached.name;
          return 'Stittch Team';
        }

        let classTeacherProfiles = {};
        async function loadClassTeacherProfile(cls){
          if (!cls || cls.role === 'teacher' || !cls.teacherId) return;
          if (classTeacherProfiles[cls.teacherId]) return; 
          classTeacherProfiles[cls.teacherId] = {}; 
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('*').eq('user_id', cls.teacherId).maybeSingle();
            classTeacherProfiles[cls.teacherId] = {
              name: (data && (data.name || data.username)) || '',
              photo: (data && data.photo) || null,
              bio: (data && data.bio) || '',
            };
            const ov = document.getElementById('overlay');
            if (ov && currentOverlayKind === 'classDetail' && currentClassId === cls.id) ov.innerHTML = classDetailHTML();
          } catch (e) {  }
        }

        function classTeacherAvatarHTML(cls, sizeClass){
          const photo = cls && cls.role === 'teacher'
            ? profileData.photo
            : (cls && classTeacherProfiles[cls.teacherId] && classTeacherProfiles[cls.teacherId].photo);
          return avatarMediaHTML(photo, 'user', sizeClass);
        }

        // ---- Student roster photos (People tab) ----
        let classStudentProfiles = {};
        function classBioLineHTML(bio){
          const b = (bio || '').trim();
          if (!b) return '';
          return `<div class="text-xs text-gray-500 mt-0.5" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;">${escapeHtml(b)}</div>`;
        }
        async function loadClassStudentProfiles(cls){
          if (!cls) return;
          // Include cls.members too, not just cls.students
          const idSet = new Set((cls.students || []).map(s => s.id));
          (cls.members || []).forEach(id => { if (id && id !== cls.teacherId) idSet.add(id); });
          // People who commented on announcements: look up their real names too
          (cls.announcements || []).forEach(a => (a.comments || []).forEach(c => { if (c && c.userId && c.userId !== cls.teacherId) idSet.add(c.userId); }));
          const ids = Array.from(idSet).filter(id => id && !(classStudentProfiles[id] && classStudentProfiles[id].name) && !(classStudentProfiles[id] && classStudentProfiles[id]._t && Date.now() - classStudentProfiles[id]._t < 20000));
          if (!ids.length) return;
          ids.forEach(id => { if (!classStudentProfiles[id]) classStudentProfiles[id] = {}; classStudentProfiles[id]._t = Date.now(); });
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,name,username,photo,bio').in('user_id', ids);
            let gotName = false;
            (data || []).forEach(p => {
              if (p.name || p.username) gotName = true;
              classStudentProfiles[p.user_id] = { name: p.name || p.username || '', photo: p.photo || null, bio: p.bio || '', _t: Date.now() };
            });
            const ov = document.getElementById('overlay');
            if (gotName && ov && currentOverlayKind === 'classDetail' && currentClassId === cls.id && (classDetailTab === 'people' || classDetailTab === 'stream')) {
              ov.innerHTML = classDetailHTML();
            } else if (ov && currentOverlayKind === 'classDetail' && currentClassId === cls.id && classDetailTab === 'messages') {
              classMsgRefresh();
            }
          } catch (e) {  }
        }

        function classStudentAvatarHTML(s, sizeClass){
          const cached = s.id && classStudentProfiles[s.id];
          const photo = cached && cached.photo;
          return avatarMediaHTML(photo, 'user', sizeClass);
        }

        function openClassDetail(id){
          currentClassId = id;
          classDetailTab = 'stream';
          classDetailMenuOpen = false;
          openOverlay('classDetail');
          const cls = myClasses.find(c => c.id === id);
          if (cls) { loadClassTeacherProfile(cls); loadClassStudentProfiles(cls); }
          classMsgThread = null; classMsgDraft = ''; classMsgFromPeople = false;
          loadClassMessages(id); subscribeClassMessages(id);
        }

        async function leaveCurrentClass(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const idToRemove = currentClassId;
          myClasses = myClasses.filter(c => c.id !== idToRemove);
          currentClassId = null;
          closeOverlay();
          const sb = getSupabaseClient();
          if (!sb || !cls || !idToRemove) return;
          try {
            if (cls.role === 'teacher') {
              await sb.from(CLASSES_TABLE).delete().eq('id', idToRemove);
            } else {
              await sb.rpc('leave_class', { p_id: idToRemove });
            }
          } catch (e) { console.warn('Removing space failed:', e); }
        }

        function cancelCourseEnrollment(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (cls) {
            Object.keys(jobApplications).forEach(jobId => {
              const app = jobApplications[jobId];
              if (app && app.classId === cls.id) {
                delete app.classId;
                delete app.status;
                delete app.appliedDate;
                delete app.statusUpdatedDate;
              }
            });
            queueSaveUserState();
          }
          leaveCurrentClass();
        }

        function classDetailSwitchTab(tab){
          if (CLASS_SUBPAGES.includes(tab) && !CLASS_SUBPAGES.includes(classDetailTab)) classDetailPrevTab = classDetailTab;
          classDetailTab = tab;
          document.getElementById('overlay').innerHTML = classDetailHTML();
        }

        function classDetailTabBtn(key, label){
          const active = classDetailTab === key;
          // min-w-0 + truncate: without these, a button's intrinsic content width (min-width:auto is
          // the flexbox default) can force the row wider than its container once all four tabs are
          return `<button onclick="classDetailSwitchTab('${key}')" class="seg-btn ${active ? 'on' : ''}">${label}</button>`;
        }

        function confirmDeleteCurrentClass(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          openLeaveClassModal(leaveCurrentClass, `Delete ${cls.name}?`, `This permanently deletes the space for you and every member in it, along with its stream, tasks, and materials. This can't be undone.`, 'trash');
        }
        function confirmLeaveCurrentClass(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          openLeaveClassModal(leaveCurrentClass, `Leave ${cls.name}?`, `You'll be removed from this space and its materials until you rejoin.`);
        }
        function confirmCancelCourseEnrollment(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          openLeaveClassModal(cancelCourseEnrollment, `Cancel enrollment in ${cls.name}?`, `You'll lose access to this course's materials until you enroll again.`);
        }

        function classDetailHTML(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const showAdminDashboard = isCurrentUserAdmin() && cls.role === 'teacher';
          if (CLASS_SUBPAGES.includes(classDetailTab)) return classSubPageHTML(cls);
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto no-scrollbar" style="padding-bottom:50px;">
              ${classDetailHeaderHTML(cls.name, cls.role === 'teacher')}
              <div class="px-5">
                <div class="class-color-card rounded-3xl p-5 text-white relative overflow-hidden mb-4" style="${cls.photo ? `background-image:linear-gradient(rgba(10,37,64,0.45),rgba(10,37,64,0.45)),url('${cls.photo}');background-size:cover;background-position:center;` : classCardBackgroundStyle(cls)}min-height:104px;">
                  ${cls.photo ? '' : `<svg viewBox="0 0 300 100" preserveAspectRatio="none" class="absolute inset-0 w-full h-full" style="opacity:0.16;">${classCardMotifs[classCardIndex(cls) % classCardMotifs.length]}</svg>`}
                  <div class="nm-wrap nm-left text-xl font-bold font-display mb-1 relative"><span class="nm-inner">${escapeHtml(cls.name)}</span></div>
                  <div class="flex items-center justify-between gap-3 mb-3 relative">
                    <div class="text-sm text-white/85 truncate">${cls.section ? escapeHtml(cls.section) : ''}</div>
                    ${classFeeLabel(cls) ? `<div class="text-sm font-bold text-white/95 flex-shrink-0">${classFeeLabel(cls)}</div>` : ''}
                  </div>
                  ${cls.description ? `<div class="text-xs text-white/80 relative" style="margin-bottom:10px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(cls.description)}</div>` : ''}
                  ${cls.code ? `<button onclick="copyClassCode('${cls.code}',this)" class="items-center gap-2 bg-white/15 rounded-full pl-3 pr-2 py-1.5 text-xs font-semibold relative" style="display:inline-flex;">
                    <span class="tracking-widest">Code: ${cls.code}</span>${Icon('copy','w-3.5 h-3.5')}
                  </button>` : ''}
                </div>
                ${(cls.isCourse && cls.role !== 'teacher') ? `
                <button onclick="confirmCancelCourseEnrollment()" class="w-full flex items-center justify-center gap-2 rounded-2xl py-2.5 mb-4 font-semibold text-xs text-red-500 border border-red-100 bg-red-50">
                  ${Icon('trash','w-3.5 h-3.5')} Cancel Enrollment
                </button>` : ''}
                ${cls.role !== 'teacher' ? reportClassButtonHTML(cls.isCourse ? 'course' : 'class', cls.id, cls.name) : ''}
                ${cls.role === 'teacher' ? lectureActionPillsHTML() : ''}
                <div class="seg-bar mb-3">
                  ${showAdminDashboard ? classDetailTabBtn('dashboard','Dashboard') : ''}
                  ${classDetailTabBtn('stream','Stream')}
                  ${classDetailTabBtn('classwork','Tasks')}
                </div>
                ${classDetailTab === 'dashboard' && showAdminDashboard ? classDashboardTabHTML(cls) : ''}
                ${classDetailTab === 'stream' ? classStreamTabHTML(cls) : ''}
                ${classDetailTab === 'classwork' ? classClassworkTabHTML(cls) : ''}
              </div>
              </div>
            </div>`;
        }

        // ---- Class sub-pages: People, Class profile (teacher) and My class report (student) ----
        const CLASS_SUBPAGES = ['people', 'profile', 'report', 'messages'];
        let classDetailPrevTab = 'stream';
        const CLS_COLORS = { blue:'#4169e1', sky:'#1e90ff', green:'#10b981', amber:'#f59e0b', red:'#ef4444', purple:'#8b5cf6', cyan:'#06b6d4', pink:'#ec4899', gray:'#9ca3af' };

        function classSubPageBack(){
          classDetailTab = (classDetailPrevTab && !CLASS_SUBPAGES.includes(classDetailPrevTab)) ? classDetailPrevTab : 'stream';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
        }

        function classStudentName(cls, s){
          const p = s && s.id ? classStudentProfiles[s.id] : null;
          const own = s && s.name && s.name !== 'Space member' && s.name !== 'Member' ? s.name : '';
          return own || (p && p.name) || 'Member';
        }
        function classRound1(n){ return Math.round(n * 10) / 10; }
        function classGradeLetter(p){ return p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F'; }
        function classGradable(w){ return w.type !== 'material' && w.type !== 'poll'; }
        function classItemSubmitted(w, sid){
          return w.type === 'quiz' ? !!(w.quizSubmissions || {})[sid] : !!(w.submissions || {})[sid];
        }
        // Percent a student scored on one item, or null when there is nothing graded yet.
        function classItemPercent(w, sid){
          let p = null;
          if (w.type === 'quiz') {
            const q = (w.quizSubmissions || {})[sid];
            if (q && q.total) p = q.autoScore / q.total * 100;
          } else {
            const sub = (w.submissions || {})[sid];
            if (sub && sub.graded && w.points) p = Number(sub.score) / w.points * 100;
          }
          return p === null || isNaN(p) ? null : classRound1(Math.max(0, Math.min(100, p)));
        }
        function classFmtDuration(sec){
          const m = Math.round((sec || 0) / 60);
          return m < 60 ? m + ' min' : classRound1(m / 60) + ' hr';
        }

        function classAnalytics(cls){
          const roster = classRosterList(cls);
          const joined = roster.filter(s => s.id && !s.pending);
          const invited = roster.filter(s => !s.id || s.pending);
          const work = cls.classwork || [];
          const gradable = work.filter(classGradable);
          const rows = joined.map(s => {
            const pcts = []; let submitted = 0;
            gradable.forEach(w => {
              if (classItemSubmitted(w, s.id)) submitted++;
              const p = classItemPercent(w, s.id);
              if (p !== null) pcts.push(p);
            });
            const overall = pcts.length ? classRound1(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
            return { id: s.id, name: classStudentName(cls, s), overall, graded: pcts.length, submitted, total: gradable.length };
          });
          const ranked = rows.filter(r => r.overall !== null).sort((a, b) => b.overall - a.overall || b.submitted - a.submitted);
          const unranked = rows.filter(r => r.overall === null);
          const average = ranked.length ? classRound1(ranked.reduce((a, r) => a + r.overall, 0) / ranked.length) : null;
          const dist = { A: 0, B: 0, C: 0, D: 0, F: 0 };
          ranked.forEach(r => { dist[classGradeLetter(r.overall)]++; });
          const perItem = gradable.map(w => {
            const ps = joined.map(s => classItemPercent(w, s.id)).filter(p => p !== null);
            return { title: w.title || 'Untitled', type: w.type, avg: ps.length ? classRound1(ps.reduce((a, b) => a + b, 0) / ps.length) : null };
          }).filter(i => i.avg !== null);
          const possible = joined.length * gradable.length;
          const done = rows.reduce((a, r) => a + r.submitted, 0);
          const completion = possible ? Math.round(done / possible * 100) : null;
          const byType = { assignment: 0, question: 0, quiz: 0, poll: 0, material: 0 };
          work.forEach(w => { byType[Object.prototype.hasOwnProperty.call(byType, w.type) ? w.type : 'assignment']++; });
          const comments = (cls.announcements || []).reduce((a, x) => a + (x.comments || []).length, 0);
          const submissions = work.filter(w => ['quiz', 'poll', 'material'].indexOf(w.type) === -1).reduce((a, w) => a + Object.keys(w.submissions || {}).length, 0);
          const quizAttempts = work.filter(w => w.type === 'quiz').reduce((a, w) => a + Object.keys(w.quizSubmissions || {}).length, 0);
          const pollVotes = work.filter(w => w.type === 'poll').reduce((a, w) => a + (w.options || []).reduce((s, o) => s + (o.votes || 0), 0), 0);
          const callLog = cls.callLog || [];
          const callSeconds = callLog.reduce((a, c) => a + (c.seconds || 0), 0);
          const lectures = cls.lectures || [];
          return {
            joined, invited, requests: (cls.pendingRequests || []).length, work, gradable, rows, ranked, unranked, average, dist, perItem,
            completion, done, possible, byType, comments, submissions, quizAttempts, pollVotes,
            interactions: comments + submissions + quizAttempts + pollVotes,
            callLog, callSeconds, upcoming: lectures.filter(l => l.status !== 'live').length, live: lectures.filter(l => l.status === 'live').length,
          };
        }

        // One student's own numbers (used for the student-side "My class report").
        function classMyReport(cls){
          const uid = myClassworkUserId();
          const gradable = (cls.classwork || []).filter(classGradable);
          const items = gradable.map(w => {
            const submitted = uid ? classItemSubmitted(w, uid) : false;
            const percent = uid ? classItemPercent(w, uid) : null;
            let status = 'Not submitted';
            if (w.type === 'quiz') {
              const q = uid ? (w.quizSubmissions || {})[uid] : null;
              if (q) status = q.autoScore + '/' + q.total;
            } else {
              const sub = uid ? (w.submissions || {})[uid] : null;
              if (sub && sub.graded) status = sub.score + (w.points ? '/' + w.points : '');
              else if (sub) status = 'Turned in';
            }
            const joinedNow = classRosterList(cls).filter(x => x.id && !x.pending);
            const cps = joinedNow.map(x => classItemPercent(w, x.id)).filter(p => p !== null);
            const classAvg = cps.length ? classRound1(cps.reduce((a, b) => a + b, 0) / cps.length) : null;
            return { id: w.id, title: w.title || 'Untitled', type: w.type === 'quiz' ? 'Quiz' : (w.type === 'question' ? 'Question' : 'Assignment'), due: w.due || '', submitted, percent, classAvg, status };
          });
          const pcts = items.filter(i => i.percent !== null).map(i => i.percent);
          return {
            items,
            overall: pcts.length ? classRound1(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null,
            submitted: items.filter(i => i.submitted).length,
            graded: pcts.length,
            total: items.length,
          };
        }

        // ---- Small chart helpers (no panels, text sits on the page background) ----
        // Plain-language explainers shown under each chart title on the Space profile (moderator)
        // and Space report (member) pages
        const CLS_DESCRIPTIONS = {
          // Moderator: Space profile
          'Who joined': 'Members in the space next to people who were invited but have not joined, plus requests waiting for your approval. Join requests are the ones you can act on.',
          'Space activity': 'The announcements you posted each week and the minutes of calls held. Steady bars mean the space stays active, and quiet weeks show where it went still.',
          'Tasks': 'What you have posted so far, split by kind, so you can see the mix of assignments, quizzes, questions, polls and materials.',
          'Handed in vs missing': 'Work members have handed in compared with what is still missing, counted across every member and every assignment or quiz. A big missing slice means work is piling up.',
          'Interactions': 'How members take part: comments on announcements, work handed in, quiz attempts and poll votes. The tallest bar is where most of the activity happens.',
          'Calls': 'How many calls you have held, how long they ran in total, and what is scheduled or live now. The bars show the minutes of each recent call.',
          'Space performance': 'The space average on graded work, how much of it has been handed in, and how many members fall into each grade from A to F.',
          'Every member, plotted': 'A quick way to spot clusters. Members bunched near the top are doing well together, and a lone low dot is someone who may need help.',
          'Average score by task': 'The average score members earned on each graded task. Low bars point to tasks that were hard or unclear.',
          'Average by kind of work': 'Quizzes, questions and assignments compared, to show which kind of work members do best on.',
          'Top performers': 'The five members with the highest overall average across graded work.',
          'Worth a check-in': 'Members scoring under 60% or with nothing handed in yet. A short message from you can help them catch up.',
          'Latest poll': 'How members voted on the most recent poll, with the total number of votes next to the title.',
          // Member: Space report
          'Where I stand': 'Your rank among graded members, your overall grade, and your best and lowest scores. These compare you with the rest of the space.',
          'My progress': 'The work you have handed in compared with what is still to do. A fuller green slice means you are keeping up.',
          'My scores': 'The percentage you got on each of your latest graded items.',
          'Me and the space, item by item': 'Your score on each item next to the space average. When your line sits above the grey one, you did better than most of the space on that item.',
          'What I have handed in': 'Your handed-in work split by assignments, quizzes and questions.',
          'Me and the space': 'Your overall score next to the space average, so you can see at a glance whether you are ahead or behind.',
          'Still to do': 'Work that has not been handed in yet, with due dates where there are any.',
          'My tasks': 'Every task in the space and where it stands for you: your score once it is graded, or not submitted while it is still open.',
        };
        function classSectionHTML(title, sub, inner){
          // Only 'Who joined' and 'Where I stand' keep a panel; the rest sit on the page background.
          const panel = (title === 'Who joined' || title === 'Where I stand');
          const desc = CLS_DESCRIPTIONS[title];
          return `
            <div class="${panel ? 'bg-white rounded-3xl p-5 shadow-sm fc-panel' : 'class-flat-section'}" style="margin-bottom:${panel ? '16px' : '28px'};${panel ? '' : 'padding:0 4px;'}">
              <div class="font-semibold text-base text-gray-800" style="margin-bottom:${(sub || desc) ? '2px' : '12px'};">${title}</div>
              ${sub ? `<div class="text-xs text-gray-400" style="margin:0 0 ${desc ? '6px' : '14px'};">${sub}</div>` : ''}
              ${desc ? `<div class="text-xs" style="color:#6b7280;line-height:1.55;margin:${sub ? '0' : '3px'} 0 14px;">${desc}</div>` : ''}
              ${inner}
            </div>`;
        }
        function classWhoJoinedHTML(slices){
          const total = slices.reduce((n, x) => n + x.value, 0);
          const r = 34, C = 2 * Math.PI * r;
          let off = 0;
          const arcs = total ? slices.filter(x => x.value > 0).map(x => {
            const len = x.value / total * C;
            const a = `<circle cx="45" cy="45" r="${r}" fill="none" stroke="${x.color}" stroke-width="12" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 45 45)"/>`;
            off += len; return a;
          }).join('') : '';
          const rows = slices.map((x, i) => `
            <div class="flex items-center justify-between text-sm text-gray-700" style="padding:8px 0;${i ? 'border-top:1px solid rgba(128,128,128,0.15);' : ''}">
              <span class="flex items-center gap-2"><span style="width:8px;height:8px;border-radius:50%;background:${x.color};display:inline-block;"></span>${x.label}</span>
              <span class="font-bold">${x.value}</span>
            </div>`).join('');
          return `
            <div data-act-sec class="bg-white rounded-3xl p-5 shadow-sm fc-panel" style="margin-bottom:16px;">
              <div class="flex items-center justify-between">
                <div class="text-base" style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;color:#1f2937;">Who joined</div>
                <button type="button" aria-label="What this shows" onclick="actToggleInfo(this)" style="width:22px;height:22px;border-radius:50%;background:#eceef1;color:#4b5563;font-size:12px;">i</button>
              </div>
              <div data-act-info class="text-xs" style="display:none;color:#6b7280;line-height:1.55;margin-top:8px;">${CLS_DESCRIPTIONS['Who joined']}</div>
              <div class="flex items-center" style="gap:18px;margin-top:14px;">
                <svg viewBox="0 0 90 90" width="84" height="84" style="flex-shrink:0;"><circle cx="45" cy="45" r="${r}" fill="none" stroke="#e5e7eb" stroke-width="12"/>${arcs}</svg>
                <div class="flex-1">${rows}</div>
              </div>
              ${total ? '' : '<div class="text-xs text-gray-400 text-center" style="margin-top:12px;">Nobody has joined yet.</div>'}
            </div>`;
        }
        function classTilesHTML(tiles){
          return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px 16px;margin-bottom:28px;">${tiles.map(t => `
            <div>
              <div class="font-bold font-display" style="font-size:26px;line-height:1.1;color:${t.c};">${t.v}</div>
              <div class="text-xs text-gray-400" style="margin-top:3px;">${t.l}</div>
            </div>`).join('')}</div>`;
        }
        function classBarsHTML(items, opts){
          opts = opts || {};
          const h = opts.height || 120;
          const max = opts.max || Math.max(1, ...items.map(i => i.value));
          const cols = items.map(i => {
            const bh = i.value ? Math.max(4, Math.round(i.value / max * h)) : 2;
            return `<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:${h + 20}px;">
              <div style="font-size:10px;font-weight:700;color:#4b5563;margin-bottom:3px;">${i.display != null ? i.display : i.value}</div>
              <div style="width:100%;max-width:34px;height:${bh}px;background:${i.color || CLS_COLORS.sky};border-radius:8px 8px 3px 3px;"></div>
            </div>`;
          }).join('');
          const labels = items.map(i => `<div style="flex:1;min-width:0;text-align:center;font-size:10px;color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(i.label)}</div>`).join('');
          return `<div style="display:flex;gap:8px;align-items:flex-end;border-bottom:1px solid #e5e7eb;">${cols}</div><div style="display:flex;gap:8px;margin-top:6px;">${labels}</div>`;
        }
        function classHBarsHTML(items){
          return items.map(i => `
            <div style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;gap:12px;font-size:13px;margin-bottom:5px;">
                <span class="font-semibold text-gray-700" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i.rank ? i.rank + '. ' : ''}${escapeHtml(i.label)}</span>
                <span class="font-bold flex-shrink-0" style="color:${i.color || CLS_COLORS.sky};">${i.display}</span>
              </div>
              <div style="height:8px;border-radius:999px;background:#eef0f4;overflow:hidden;"><div style="height:100%;width:${Math.max(0, Math.min(100, i.value))}%;border-radius:999px;background:${i.color || CLS_COLORS.sky};"></div></div>
            </div>`).join('');
        }
        function classPieHTML(slices, emptyMsg){
          if (emptyMsg && !slices.some(s => s.value > 0)) return classNoDataHTML(emptyMsg, 'pie');
          if (typeof actPieHTML === 'function') return actPieHTML(slices, emptyMsg);
          return classHBarsHTML(slices.map(s => ({ label: s.label, value: s.value, display: String(s.value), color: s.color })));
        }
        // Empty state: a small faded graph illustration above the message.
        function classNoDataHTML(msg, kind){
          const C = CLS_COLORS;
          const art = {
            bars: `<svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true">
              <rect x="10" y="38" width="16" height="22" rx="5" fill="${C.sky}" opacity="0.30"/>
              <rect x="34" y="22" width="16" height="38" rx="5" fill="${C.purple}" opacity="0.30"/>
              <rect x="58" y="30" width="16" height="30" rx="5" fill="${C.cyan}" opacity="0.30"/>
              <rect x="82" y="10" width="16" height="50" rx="5" fill="${C.green}" opacity="0.30"/>
              <rect x="4" y="61" width="112" height="2" rx="1" fill="#9ca3af" opacity="0.25"/></svg>`,
            pie: `<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
              <circle cx="32" cy="32" r="22" fill="none" stroke="${C.sky}" stroke-opacity="0.30" stroke-width="10" stroke-dasharray="52 138" transform="rotate(-90 32 32)"/>
              <circle cx="32" cy="32" r="22" fill="none" stroke="${C.amber}" stroke-opacity="0.30" stroke-width="10" stroke-dasharray="36 138" stroke-dashoffset="-54" transform="rotate(-90 32 32)"/>
              <circle cx="32" cy="32" r="22" fill="none" stroke="${C.green}" stroke-opacity="0.30" stroke-width="10" stroke-dasharray="28 138" stroke-dashoffset="-92" transform="rotate(-90 32 32)"/></svg>`,
            line: `<svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true">
              <path d="M6 50 L28 36 L50 42 L74 20 L96 28 L114 10 L114 60 L6 60 Z" fill="${C.sky}" opacity="0.12"/>
              <path d="M6 50 L28 36 L50 42 L74 20 L96 28 L114 10" fill="none" stroke="${C.sky}" stroke-opacity="0.40" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="74" cy="20" r="3.5" fill="${C.sky}" opacity="0.45"/><circle cx="114" cy="10" r="3.5" fill="${C.sky}" opacity="0.45"/></svg>`,
            list: `<svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true">
              <rect x="10" y="8" width="100" height="14" rx="7" fill="${C.sky}" opacity="0.18"/><circle cx="19" cy="15" r="4" fill="${C.sky}" opacity="0.35"/>
              <rect x="10" y="26" width="100" height="14" rx="7" fill="${C.purple}" opacity="0.18"/><circle cx="19" cy="33" r="4" fill="${C.purple}" opacity="0.35"/>
              <rect x="10" y="44" width="100" height="14" rx="7" fill="${C.green}" opacity="0.18"/><circle cx="19" cy="51" r="4" fill="${C.green}" opacity="0.35"/></svg>`,
          }[kind || 'bars'];
          return `<div class="flex flex-col items-center text-center" style="padding:6px 0 2px;"><div style="margin-bottom:10px;">${art}</div><div class="text-sm text-gray-400">${msg}</div></div>`;
        }

        function classAvgOf(arr){ return arr.length ? classRound1(arr.reduce((x, y) => x + y, 0) / arr.length) : null; }
        function classWeeklyData(cls){
          const WK = 8;
          if (typeof insightsWeekBuckets !== 'function') return null;
          const b = insightsWeekBuckets(WK);
          const ann = new Array(WK).fill(0), calls = new Array(WK).fill(0);
          (cls.announcements || []).forEach(a => { const i = b.idxOf(a.createdAt); if (i >= 0) ann[i]++; });
          (cls.callLog || []).forEach(c => { const i = b.idxOf(c.endedAt ? new Date(c.endedAt).getTime() : 0); if (i >= 0) calls[i] += Math.round((c.seconds || 0) / 60); });
          return { labels: b.labels, ann, calls };
        }
        function classExtras(cls, A){
          const groups = {};
          A.perItem.forEach(i => { const k = i.type === 'quiz' ? 'Quizzes' : (i.type === 'question' ? 'Questions' : 'Assignments'); (groups[k] = groups[k] || []).push(i.avg); });
          const tc = { Quizzes: CLS_COLORS.purple, Questions: CLS_COLORS.cyan, Assignments: CLS_COLORS.sky };
          const typeRows = Object.keys(groups).map(k => { const v = classAvgOf(groups[k]); return { label: k, value: v, display: v + '%', color: tc[k] }; });
          const attention = A.rows
            .filter(r => (r.overall !== null && r.overall < 60) || (r.total > 0 && r.submitted === 0))
            .sort((a, b) => (a.overall === null ? -1 : a.overall) - (b.overall === null ? -1 : b.overall))
            .slice(0, 6).map(r => ({ name: r.name, note: r.overall !== null ? r.overall + '% average' : 'Nothing handed in' }));
          const poll = A.work.find(w => w.type === 'poll') || null;
          let pollRows = [], pollTotal = 0;
          if (poll) {
            pollTotal = (poll.options || []).reduce((t, o) => t + (o.votes || 0), 0);
            pollRows = (poll.options || []).map(o => ({ label: o.text || 'Option', value: pollTotal ? Math.round((o.votes || 0) / pollTotal * 100) : 0, display: (o.votes || 0) + ' vote' + ((o.votes || 0) === 1 ? '' : 's'), color: CLS_COLORS.amber }));
          }
          const pts = A.ranked.map((r, i) => ({ x: A.ranked.length - 1 - i, y: r.overall, size: i === 0 ? 18 : 12, color: i === 0 ? CLS_COLORS.amber : CLS_COLORS.sky, tip: r.name + ' - ' + r.overall + '%' }));
          return { typeRows, attention, poll, pollRows, pollTotal, pts, W: classWeeklyData(cls) };
        }
        function classStudentExtras(cls, R, A){
          const uid = myClassworkUserId();
          const scored = R.items.filter(i => i.percent !== null);
          const rank = uid ? A.ranked.findIndex(r => r.id === uid) + 1 : 0;
          const best = scored.length ? Math.max(...scored.map(i => i.percent)) : null;
          const worst = scored.length ? Math.min(...scored.map(i => i.percent)) : null;
          const tc = { Assignment: CLS_COLORS.sky, Quiz: CLS_COLORS.purple, Question: CLS_COLORS.cyan };
          const typeSlices = ['Assignment', 'Quiz', 'Question'].map(t => ({ label: t + 's handed in', value: R.items.filter(i => i.type === t && i.submitted).length, color: tc[t] }));
          const todo = R.items.filter(i => !i.submitted);
          const recent = scored.slice(-8);
          return { scored, rank, best, worst, typeSlices, todo, recent };
        }

        function classProfileBodyHTML(cls){
          const A = classAnalytics(cls);
          const X = classExtras(cls, A);
          const gradeColors = { A: CLS_COLORS.green, B: CLS_COLORS.sky, C: CLS_COLORS.amber, D: '#f97316', F: CLS_COLORS.red };
          const callBars = A.callLog.slice(-6).map(c => ({
            label: c.endedAt ? new Date(c.endedAt).getDate() + '/' + (new Date(c.endedAt).getMonth() + 1) : '',
            value: Math.round((c.seconds || 0) / 60), color: CLS_COLORS.green,
          }));
          const top = A.ranked.slice(0, 5);
          const weekly = (X.W && typeof insightsBarChartHTML === 'function' && typeof insightsLineChartHTML === 'function')
            ? classSectionHTML('Space activity', 'Announcements posted, last 8 weeks',
                insightsBarChartHTML(X.W.labels, X.W.ann, CLS_COLORS.blue)
                + `<div class="font-semibold text-xs text-gray-600" style="margin:18px 0 8px;">Call minutes per week</div>`
                + insightsLineChartHTML(X.W.labels, [{ name: 'Call minutes', color: CLS_COLORS.green, values: X.W.calls, area: true }]))
            : '';
          return `
            ${classWhoJoinedHTML([
                { label: 'Members', value: A.joined.length, color: CLS_COLORS.sky },
                { label: 'Invited, not joined', value: A.invited.length, color: CLS_COLORS.amber },
                { label: 'Waiting for approval', value: A.requests, color: CLS_COLORS.purple },
              ])}
            ${weekly}
            ${classSectionHTML('Tasks', 'What you have posted so far',
              classBarsHTML([
                { label: 'Assign.', value: A.byType.assignment, color: CLS_COLORS.sky },
                { label: 'Quiz', value: A.byType.quiz, color: CLS_COLORS.purple },
                { label: 'Question', value: A.byType.question, color: CLS_COLORS.cyan },
                { label: 'Poll', value: A.byType.poll, color: CLS_COLORS.amber },
                { label: 'Material', value: A.byType.material, color: CLS_COLORS.green },
              ]))}
            ${classSectionHTML('Handed in vs missing', 'Turn-ins across every member and every assignment or quiz',
              classPieHTML([
                { label: 'Handed in', value: A.done, color: CLS_COLORS.green },
                { label: 'Missing', value: Math.max(0, A.possible - A.done), color: CLS_COLORS.amber },
              ], 'Nothing to hand in yet.'))}
            ${classSectionHTML('Interactions', 'How members are engaging with the space',
              classBarsHTML([
                { label: 'Comments', value: A.comments, color: CLS_COLORS.sky },
                { label: 'Turn-ins', value: A.submissions, color: CLS_COLORS.green },
                { label: 'Quiz tries', value: A.quizAttempts, color: CLS_COLORS.purple },
                { label: 'Votes', value: A.pollVotes, color: CLS_COLORS.amber },
              ]))}
            ${classSectionHTML('Calls', 'Live sessions and calls in this space',
              classTilesHTML([
                { v: A.callLog.length, l: 'Calls held', c: CLS_COLORS.green },
                { v: classFmtDuration(A.callSeconds), l: 'Total call time', c: CLS_COLORS.sky },
                { v: A.upcoming, l: 'Scheduled', c: CLS_COLORS.amber },
                { v: A.live, l: 'Live now', c: CLS_COLORS.red },
              ]) + (callBars.length ? `<div class="text-xs text-gray-400" style="margin-bottom:10px;">Minutes per call (latest ${callBars.length})</div>${classBarsHTML(callBars)}` : classNoDataHTML('Calls you end will show up here.', 'line')))}
            ${classSectionHTML('Space performance', 'Based on graded assignments and quizzes',
              classTilesHTML([
                { v: A.average !== null ? A.average + '%' : '--', l: 'Space average', c: CLS_COLORS.sky },
                { v: A.completion !== null ? A.completion + '%' : '--', l: 'Work handed in', c: CLS_COLORS.green },
              ]) + (A.ranked.length
                ? `<div class="text-xs text-gray-400" style="margin-bottom:10px;">Members per grade</div>${classBarsHTML(['A', 'B', 'C', 'D', 'F'].map(g => ({ label: g, value: A.dist[g], color: gradeColors[g] })))}`
                : classNoDataHTML('Grades will appear once you score some work.', 'bars')))}
            ${classSectionHTML('Every member, plotted', 'Each dot is a member: higher means a better average. The gold dot is the top member.',
              typeof actScatterHTML === 'function' ? actScatterHTML(X.pts, { xLeft: 'Lowest', xRight: 'Highest', empty: 'Members will be plotted here once they have graded work.', legend: '' }) : classNoDataHTML('Not available.'))}
            ${A.perItem.length ? classSectionHTML('Average score by task', null, classHBarsHTML(A.perItem.slice(0, 12).map(i => ({ label: i.title, value: i.avg, display: i.avg + '%', color: CLS_COLORS.sky })))) : ''}
            ${X.typeRows.length > 1 ? classSectionHTML('Average by kind of work', 'Quizzes, questions and assignments compared', classHBarsHTML(X.typeRows)) : ''}
            ${classSectionHTML('Top performers', 'Highest overall average',
              top.length ? classHBarsHTML(top.map((r, i) => ({ rank: i + 1, label: r.name, value: r.overall, display: r.overall + '%', color: i === 0 ? CLS_COLORS.amber : CLS_COLORS.sky })))
                : classNoDataHTML('Nobody has a graded score yet.'))}
            ${X.attention.length ? classSectionHTML('Worth a check-in', 'Members under 60% or with nothing handed in',
              X.attention.map((r, idx) => `
                <div class="flex items-center justify-between gap-3 py-3" style="${idx < X.attention.length - 1 ? 'border-bottom:1px solid rgba(0,0,0,0.07);' : ''}">
                  <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(r.name)}</div>
                  <div class="text-sm font-bold flex-shrink-0" style="color:${CLS_COLORS.red};">${escapeHtml(r.note)}</div>
                </div>`).join('')) : ''}
            ${X.poll ? classSectionHTML('Latest poll', escapeHtml(X.poll.title || 'Poll') + ' &middot; ' + X.pollTotal + ' vote' + (X.pollTotal === 1 ? '' : 's'),
              X.pollTotal ? classHBarsHTML(X.pollRows) : classNoDataHTML('No votes yet.')) : ''}
            <div class="text-xs text-gray-400" style="margin-bottom:8px;">The downloadable report also lists every member with their grades and ranking.</div>`;
        }

        function classMyReportBodyHTML(cls){
          const R = classMyReport(cls);
          const A = classAnalytics(cls);
          const X = classStudentExtras(cls, R, A);
          const compare = [];
          if (R.overall !== null) compare.push({ label: 'You', value: R.overall, display: R.overall + '%', color: CLS_COLORS.sky });
          if (A.average !== null) compare.push({ label: 'Space average', value: A.average, display: A.average + '%', color: CLS_COLORS.gray });
          const lineChart = (X.recent.length >= 2 && typeof insightsLineChartHTML === 'function')
            ? classSectionHTML('Me and the space, item by item', 'Items in order, oldest to newest',
                insightsLineChartHTML(X.recent.map((_, i) => String(i + 1)), [
                  { name: 'Me', color: CLS_COLORS.sky, values: X.recent.map(i => i.percent), area: true },
                  { name: 'Space average', color: CLS_COLORS.gray, values: X.recent.map(i => i.classAvg != null ? i.classAvg : 0) },
                ])) : '';
          return `
            ${classSectionHTML('Where I stand', 'Compared with the rest of the space',
              classTilesHTML([
                { v: X.rank ? X.rank + ' of ' + A.ranked.length : '--', l: 'My rank', c: CLS_COLORS.amber },
                { v: R.overall !== null ? classGradeLetter(R.overall) : '--', l: 'My grade', c: CLS_COLORS.sky },
                { v: X.best !== null ? X.best + '%' : '--', l: 'Best score', c: CLS_COLORS.green },
                { v: X.worst !== null ? X.worst + '%' : '--', l: 'Lowest score', c: CLS_COLORS.red },
              ]))}
            ${classSectionHTML('My progress', 'Handed in compared with still to do',
              classPieHTML([
                { label: 'Handed in', value: R.submitted, color: CLS_COLORS.green },
                { label: 'Not yet', value: Math.max(0, R.total - R.submitted), color: CLS_COLORS.amber },
              ], 'No assignments or quizzes yet.'))}
            ${classSectionHTML('My scores', 'Percent on each graded item',
              X.scored.length ? classBarsHTML(X.scored.slice(-8).map(i => ({ label: i.title, value: i.percent, display: i.percent + '%', color: CLS_COLORS.sky })), { max: 100 }) : classNoDataHTML('Your graded work will show up here.'))}
            ${lineChart}
            ${classSectionHTML('What I have handed in', 'By kind of work', classPieHTML(X.typeSlices, 'Nothing handed in yet.'))}
            ${compare.length > 1 ? classSectionHTML('Me and the space', null, classHBarsHTML(compare)) : ''}
            ${X.todo.length ? classSectionHTML('Still to do', 'Not handed in yet',
              X.todo.map((i, idx) => `
                <div class="flex items-center justify-between gap-3 py-3" style="${idx < X.todo.length - 1 ? 'border-bottom:1px solid rgba(0,0,0,0.07);' : ''}">
                  <div class="min-w-0">
                    <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(i.title)}</div>
                    <div class="text-xs text-gray-400">${i.type}${i.due ? ' &middot; Due ' + escapeHtml(i.due) : ''}</div>
                  </div>
                  <div class="text-sm font-bold flex-shrink-0" style="color:${CLS_COLORS.amber};">To do</div>
                </div>`).join('')) : ''}
            ${classSectionHTML('My tasks', null, R.items.length ? R.items.map((i, idx) => `
              <div class="flex items-center justify-between gap-3 py-3" style="${idx < R.items.length - 1 ? 'border-bottom:1px solid rgba(0,0,0,0.07);' : ''}">
                <div class="min-w-0">
                  <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(i.title)}</div>
                  <div class="text-xs text-gray-400">${i.type}${i.due ? ' &middot; Due ' + escapeHtml(i.due) : ''}</div>
                </div>
                <div class="text-sm font-bold flex-shrink-0" style="color:${i.submitted ? CLS_COLORS.green : '#9ca3af'};">${escapeHtml(i.status)}</div>
              </div>`).join('') : classNoDataHTML('Nothing has been assigned yet.', 'list'))}`;
        }

        // The strip of bars on the hero card
        function classHeroBarsHTML(series, isTeacher){
          const vals = (series || []).filter(v => v !== null && v !== undefined && !isNaN(v)).slice(-8);
          if (!vals.length) {
            const art = [40,65,35,80,55,90,60,100].map(h => `<i style="height:${h}%;"></i>`).join('');
            return `<div class="myact-hero-bars" aria-hidden="true" style="opacity:.2;">${art}</div>
              <div class="text-[11px] text-blue-100" style="margin-top:8px;opacity:.85;">${isTeacher ? 'Average scores will chart here once work is graded' : 'Your scores will chart here once work is graded'}</div>`;
          }
          const bars = vals.map(v => {
            const pct = Math.max(0, Math.min(100, v));
            return `<i title="${classRound1(pct)}%" style="height:${Math.max(6, pct)}%;flex:0 0 calc((100% - 42px) / 8);"></i>`;
          }).join('');
          return `<div class="myact-hero-bars" role="img" aria-label="${isTeacher ? 'Average score per item' : 'My score per item'}" style="opacity:.75;">${bars}</div>
            <div class="text-[11px] text-blue-100" style="margin-top:8px;">${isTeacher ? 'Space average per item' : 'My score per item'}, latest ${vals.length}</div>`;
        }
        function classHeroHTML(stats, isTeacher, series){
          return `
            <div class="rounded-3xl p-5 stat-hero-pill class-hero-card" style="position:relative;overflow:hidden;">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="text-xs text-blue-200 font-semibold uppercase tracking-wide">${isTeacher ? 'Your space at a glance' : 'Your progress at a glance'}</div>
                  <div class="flex gap-5" style="margin-top:12px;">
                    ${stats.map(t => `<div><div class="text-2xl font-bold font-display" style="line-height:1;">${t.v}</div><div class="text-[11px] text-blue-100">${t.l}</div></div>`).join('')}
                  </div>
                </div>
                <button type="button" onclick="downloadClassReport()" aria-label="${isTeacher ? 'Download space report' : 'Download my report'}" class="myact-dl-circle class-report-dl">${Icon('download','w-5 h-5')}</button>
              </div>
              ${classHeroBarsHTML(series, isTeacher)}
            </div>`;
        }
        function classPanelsHTML(tiles){
          return `<div class="flex gap-3">${tiles.map(t => `<div class="flex-1 bg-white rounded-2xl px-4 py-3 shadow-sm fc-tile"><div class="font-bold text-lg font-display" style="color:${t.c};line-height:1.1;">${t.v}</div><div class="text-[11px] text-gray-400" style="margin-top:2px;">${t.l}</div></div>`).join('')}</div>`;
        }
        function classSubPageHeroHTML(cls, tab, isTeacher){
          if (tab === 'profile') {
            const A = classAnalytics(cls);
            return classHeroHTML([
              { v: A.joined.length, l: 'Members' },
              { v: A.work.length, l: 'Tasks' },
              { v: A.interactions, l: 'Interactions' },
            ], true, A.perItem.map(i => i.avg)) + `<div style="height:16px;"></div>` + classPanelsHTML([
              { v: A.callLog.length, l: 'Calls held', c: CLS_COLORS.green },
              { v: A.average !== null ? A.average + '%' : '--', l: 'Space average', c: CLS_COLORS.sky },
              { v: A.completion !== null ? A.completion + '%' : '--', l: 'Handed in', c: CLS_COLORS.amber },
            ]);
          }
          const R = classMyReport(cls);
          const A = classAnalytics(cls);
          return classHeroHTML([
            { v: R.overall !== null ? R.overall + '%' : '--', l: 'Score' },
            { v: R.submitted + '/' + R.total, l: 'Handed in' },
            { v: R.graded, l: 'Graded' },
          ], false, R.items.filter(i => i.percent !== null).map(i => i.percent)) + `<div style="height:16px;"></div>` + classPanelsHTML([
            { v: A.average !== null ? A.average + '%' : '--', l: 'Space average', c: CLS_COLORS.gray },
            { v: R.submitted, l: 'Handed in', c: CLS_COLORS.green },
            { v: Math.max(0, R.total - R.submitted), l: 'Still to do', c: CLS_COLORS.amber },
          ]);
        }

        function classSubPageHTML(cls){
          const isTeacher = cls.role === 'teacher';
          if (classDetailTab === 'messages') { setTimeout(classMsgAfterRender, 0); return classMessagesPageHTML(cls); }
          let tab = classDetailTab;
          if (tab === 'profile' && !isTeacher) tab = 'report';
          if (tab === 'report' && isTeacher) tab = 'profile';
          const title = tab === 'people' ? 'People' : (tab === 'profile' ? 'Space profile' : 'Space report');
          const body = tab === 'people' ? classPeopleTabHTML(cls) : (tab === 'profile' ? classProfileBodyHTML(cls) : classMyReportBodyHTML(cls));
          const hasFooter = tab !== 'people';
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto no-scrollbar" style="padding-bottom:${hasFooter ? 0 : 50}px;">
                ${(typeof wsFloatNav === 'function') ? wsFloatNav('classSubPageBack()', title) : overlayHeader(title, 'var(--top-safe-pad)', 'classSubPageBack()', null, { right: true, pb: '20px', titleSize: 'text-xl' })}
                <div class="px-5">
                  ${hasFooter ? `<div class="nm-wrap cs-sub text-sm text-gray-400" style="margin-bottom:14px;"><span class="nm-inner">${escapeHtml(cls.name)}${cls.section ? ' &middot; ' + escapeHtml(cls.section) : ''}</span></div><div style="margin-bottom:20px;">${classSubPageHeroHTML(cls, tab, isTeacher)}</div>` : ''}
                  ${body}
                  ${hasFooter ? `<div style="padding-bottom:max(24px, env(safe-area-inset-bottom));"></div>` : ''}
                </div>
              </div>
            </div>`;
        }

        // ---- Class messaging: teacher <-> student 1:1 text threads inside a class ----
        // Rows live in class_messages. A student only sees their own thread with the teacher,
        // the class owner sees all. Saved on the server so threads come back.
        let classMsgs = {};            // classId -> [rows], oldest first
        let classMsgThread = null;     // teacher only: student id of the open thread (null = list)
        let classMsgDraft = '';
        let classMsgChannel = null;
        let classMsgChannelFor = null;
        let classMsgMyId = null;

        function classMsgUnreadIn(classId, studentId){
          return (classMsgs[classId] || []).filter(m => m.sender_id !== classMsgMyId && !m.read && (!studentId || m.student_id === studentId)).length;
        }
        function classMsgUnreadTotal(){
          return classMsgUnreadIn(currentClassId);
        }
        async function loadClassMessages(classId){
          const sb = getSupabaseClient();
          if (!sb || !classId) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            classMsgMyId = me.id;
            const { data, error } = await sb.from('class_messages').select('*').eq('class_id', classId).order('created_at', { ascending: true }).limit(2000);
            if (error || !data) return;
            classMsgs[classId] = data;
            if (currentClassId === classId && classDetailTab === 'messages') classMsgRefresh();
          } catch (e) { console.warn('Loading space messages failed:', e); }
        }
        async function subscribeClassMessages(classId){
          const sb = getSupabaseClient();
          if (!sb || !classId || classMsgChannelFor === classId) return;
          if (classMsgChannel) { try { sb.removeChannel(classMsgChannel); } catch (e) {} classMsgChannel = null; }
          classMsgChannelFor = classId;
          classMsgChannel = sb.channel('class-messages:' + classId)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'class_messages', filter: 'class_id=eq.' + classId }, (payload) => classMsgIncoming(payload && payload.new))
            .subscribe();
        }
        function classMsgIncoming(row){
          if (!row || !row.id) return;
          const list = classMsgs[row.class_id] || (classMsgs[row.class_id] = []);
          if (list.some(m => m.id === row.id)) return;
          // Replace our own optimistic copy instead of showing the message twice
          const pend = list.findIndex(m => m._pending && m.sender_id === row.sender_id && m.text === row.text);
          if (pend !== -1) list[pend] = row; else list.push(row);
          const viewing = currentClassId === row.class_id && classDetailTab === 'messages' && currentOverlayKind === 'classDetail';
          const cls = myClasses.find(c => c.id === row.class_id);
          const threadOpen = viewing && cls && (cls.role !== 'teacher' || classMsgThread === row.student_id);
          if (row.sender_id !== classMsgMyId && threadOpen) classMsgMarkRead(row.class_id, row.student_id);
          if (viewing) classMsgRefresh();
        }
        async function classMsgMarkRead(classId, studentId){
          const list = classMsgs[classId] || [];
          let changed = false;
          list.forEach(m => { if (m.student_id === studentId && m.sender_id !== classMsgMyId && !m.read) { m.read = true; changed = true; } });
          if (!changed) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try { await sb.rpc('mark_class_thread_read', { p_class: classId, p_student: studentId }); } catch (e) {}
        }
        function classMsgTimeLabel(iso){
          const d = new Date(iso); if (isNaN(d)) return '';
          const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          const now = new Date();
          if (d.toDateString() === now.toDateString()) return t;
          return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' · ' + t;
        }
        function classMsgDayLabel(iso){
          const d = new Date(iso); const now = new Date();
          if (d.toDateString() === now.toDateString()) return 'Today';
          const y = new Date(now); y.setDate(now.getDate() - 1);
          if (d.toDateString() === y.toDateString()) return 'Yesterday';
          return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
        }

        function classMsgLogHTML(cls, studentId){
          const list = (classMsgs[cls.id] || []).filter(m => m.student_id === studentId);
          if (!list.length) {
            const isT = cls.role === 'teacher';
            return '';
          }
          let lastDay = '';
          return list.map(m => {
            const mine = m.sender_id === classMsgMyId;
            const day = classMsgDayLabel(m.created_at);
            const sep = day !== lastDay ? `<div class="flex justify-center"><div class="text-[11px] text-gray-400 bg-gray-50 rounded-full px-3 py-1">${day}</div></div>` : '';
            lastDay = day;
            const bubble = mine
              ? `<div class="text-white px-4 py-2.5 text-sm whitespace-pre-wrap" style="background:var(--sent-bubble); border-radius:20px 20px 0 20px;word-break:break-word;">${escapeHtml(m.text)}</div>`
              : `<div class="bg-gray-100 px-4 py-2.5 text-sm text-gray-700 whitespace-pre-wrap" style="border-radius:20px 20px 20px 0;word-break:break-word;">${escapeHtml(m.text)}</div>`;
            const foot = `<div class="text-[10px] text-gray-400 mt-1 px-1">${m._pending ? 'Sending...' : classMsgTimeLabel(m.created_at)}</div>`;
            return sep + `<div class="flex ${mine ? 'justify-end' : 'justify-start'}"><div class="flex flex-col ${mine ? 'items-end' : 'items-start'}" style="max-width:75%;">${bubble}${foot}</div></div>`;
          }).join('');
        }

        function classMsgListHTML(cls){
          // Members only show as "Member" until their public profiles are fetched, so fetch them here
          try { setTimeout(() => loadClassStudentProfiles(cls), 0); } catch (e) {}
          const roster = classRosterList(cls).filter(s => s.id && !s.pending);
          const rows = roster.map(s => {
            const msgs = (classMsgs[cls.id] || []).filter(m => m.student_id === s.id);
            const last = msgs[msgs.length - 1];
            return { s, last, unread: classMsgUnreadIn(cls.id, s.id), t: last ? Date.parse(last.created_at) : 0, name: classStudentName(cls, s) };
          }).sort((a, b) => (b.t - a.t) || a.name.localeCompare(b.name));
          if (!rows.length) return `<div class="flex flex-col items-center text-center text-gray-400 text-sm px-6" style="padding-top:36px;padding-bottom:48px;">${Icon('users','w-8 h-8')}<div class="mt-3">No members have joined this space yet. Once they do, you can text them here.</div></div>`;
          return rows.map(r => `
            <button onclick="openClassMsgThread('${r.s.id}')" class="w-full flex items-center gap-3 py-3 text-left border-b border-gray-100">
              <span class="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${classStudentAvatarHTML(r.s, 'w-5 h-5')}</span>
              <span class="flex-1 min-w-0">
                <span class="block font-semibold text-sm text-gray-800 truncate">${escapeHtml(r.name)}</span>
                <span class="block text-xs ${r.unread ? 'text-gray-700 font-semibold' : 'text-gray-400'} truncate">${r.last ? (r.last.sender_id === classMsgMyId ? 'You: ' : '') + escapeHtml(r.last.text) : 'Tap to send a message'}</span>
              </span>
              <span class="flex flex-col items-end gap-1 flex-shrink-0">
                ${r.last ? `<span class="text-[10px] text-gray-400">${formatNotifTime(r.t)}</span>` : ''}
                ${r.unread ? `<span class="min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center" style="background:${ROYAL};">${r.unread}</span>` : ''}
              </span>
            </button>`).join('');
        }

        // Desktop breadcrumb for Messages: Workspace | Spaces | Space | Messages (| member name). Hidden on phones by CSS.
        function classMsgCrumbHTML(cls, title, inThread, isTeacher){
          if (typeof wsSpaceCrumb !== 'function') return '';
          let crumb;
          if (!inThread) {
            crumb = wsSpaceCrumb(cls, 'Messages', 'classSubPageBack()');
          } else {
            // Teachers step back to the list (or to People if the chat was opened from there); students step back to the space
            const mid = isTeacher ? (classMsgFromPeople ? 'People' : 'Messages') : 'Messages';
            const midFn = isTeacher ? 'classMsgBack()' : 'classSubPageBack()';
            crumb = wsSpaceCrumb(cls, 'Messages', 'classSubPageBack()').replace('<b>Messages</b>',
              '<button type="button" onclick="' + midFn + '">' + mid + '</button><i>|</i><b>' + escapeHtml(title) + '</b>');
          }
          return `<div class="ws-hdr ws-dcrumb cm-dcrumb">${crumb}</div>`;
        }

        function classMessagesPageHTML(cls, inline){
          const isTeacher = cls.role === 'teacher';
          const studentId = isTeacher ? classMsgThread : classMsgMyId;
          const inThread = !!studentId;
          let title = 'Messages';
          if (inThread) {
            if (isTeacher) {
              const s = classRosterList(cls).find(x => x.id === studentId);
              title = s ? classStudentName(cls, s) : 'Member';
            } else title = classTeacherDisplayName(cls);
          }
          // Desktop, opened as a tab under the space header: no page wrapper or header of its own, just the list or the chat
          if (inline) {
            if (!inThread) return `<div id="cm-list">${classMsgListHTML(cls)}</div>`;
            return `
              <div class="cm-inline">
                <div class="cm-inline-bar">${isTeacher ? `<button type="button" onclick="classMsgBack()" class="cm-inline-back" aria-label="Back to messages">${Icon('back','w-4 h-4')}</button>` : ''}<b class="truncate">${escapeHtml(title)}</b></div>
                <div id="cm-log" class="cm-inline-log no-scrollbar flex flex-col gap-3">${classMsgLogHTML(cls, studentId)}</div>
                <div class="cm-comp cm-inline-comp">
                  <div class="flex items-center gap-2 rounded-3xl px-2 py-1.5 convo-composer-pill">
                    ${emojiButtonHTML('cm-input', 'w-8 h-8 rounded-full convo-composer-icon-btn')}
                    <textarea id="cm-input" placeholder="Message" rows="1" maxlength="2000" oninput="classMsgDraft=this.value; autoGrowConvoInput(this);" onfocus="handleConvoInputFocus()" onblur="handleConvoInputBlur()" class="flex-1 min-w-0 bg-transparent text-sm resize-none leading-snug self-center convo-composer-textarea" style="max-height:120px;overflow-y:auto;">${escapeHtml(classMsgDraft)}</textarea>
                    <button onclick="sendClassMessage()" title="Send" class="w-8 h-8 text-white rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,.72);">${Icon('send','w-4 h-4')}</button>
                  </div>
                </div>
              </div>`;
          }
          // Phone header (hidden on desktop) + the Workspace breadcrumb header (desktop only), same as People and the other space pages
          const header = `<div class="cm-mobhdr">${overlayHeader(escapeHtml(title), 'var(--top-safe-pad)', 'classMsgBack()', null, { right: true, titleSize: 'text-xl', titleClass: 'truncate min-w-0' })}</div>` + classMsgCrumbHTML(cls, title, inThread, isTeacher);
          if (!inThread) {
            return `
              <div class="flex-1 flex flex-col overflow-hidden">
                <div class="flex-1 overflow-y-auto no-scrollbar" style="padding-bottom:50px;">
                  ${header}
                  <div class="px-5">
                    <div id="cm-list">${classMsgListHTML(cls)}</div>
                  </div>
                </div>
              </div>`;
          }
          return `
            <div class="flex-1 flex flex-col overflow-hidden" style="min-height:0;">
              <div class="flex-shrink-0">${header}</div>
              <div id="cm-log" class="flex-1 overflow-y-auto no-scrollbar px-5 pb-3 flex flex-col gap-3" style="min-height:0;">${classMsgLogHTML(cls, studentId)}</div>
              <div class="cm-comp flex-shrink-0 px-3 pt-2" style="padding-bottom:max(20px, env(safe-area-inset-bottom));">
                <div class="flex items-center gap-2 rounded-3xl px-2 py-1.5 convo-composer-pill">
                  ${emojiButtonHTML('cm-input', 'w-8 h-8 rounded-full convo-composer-icon-btn')}
                  <textarea id="cm-input" placeholder="Message" rows="1" maxlength="2000" oninput="classMsgDraft=this.value; autoGrowConvoInput(this);" onfocus="handleConvoInputFocus()" onblur="handleConvoInputBlur()" class="flex-1 min-w-0 bg-transparent text-sm resize-none leading-snug self-center convo-composer-textarea" style="max-height:120px;overflow-y:auto;">${escapeHtml(classMsgDraft)}</textarea>
                  <button onclick="sendClassMessage()" title="Send" class="w-8 h-8 text-white rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,.72);">${Icon('send','w-4 h-4')}</button>
                </div>
              </div>
            </div>`;
        }

        function classMsgScrollBottom(){
          const el = document.getElementById('cm-log');
          if (el) el.scrollTop = el.scrollHeight;
        }
        // Repaint just the message area so a half-typed reply never gets wiped by an incoming text
        function classMsgRefresh(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls || classDetailTab !== 'messages') return;
          const log = document.getElementById('cm-log');
          const list = document.getElementById('cm-list');
          if (log) {
            const studentId = cls.role === 'teacher' ? classMsgThread : classMsgMyId;
            const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
            log.innerHTML = classMsgLogHTML(cls, studentId);
            if (nearBottom) classMsgScrollBottom();
          } else if (list) {
            list.innerHTML = classMsgListHTML(cls);
          } else {
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = classDetailHTML();
          }
        }
        function classMsgAfterRender(){
          classMsgScrollBottom();
          const inp = document.getElementById('cm-input');
          if (inp && typeof autoGrowConvoInput === 'function') autoGrowConvoInput(inp);
        }
        async function openClassMessages(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          if (!classMsgMyId) { try { const me = await getCachedAuthUser(); if (me) classMsgMyId = me.id; } catch (e) {} }
          classMsgThread = null;
          classMsgFromPeople = false;
          classDetailSwitchTab('messages');
        }
        function openClassMsgThread(studentId){
          classMsgThread = studentId;
          classMsgDraft = '';
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
          classMsgAfterRender();
          classMsgMarkRead(currentClassId, studentId);
        }
        let classPeopleReturn = null;    // { scroll, tab } of the People page, restored when coming back from a member chat
        let classMsgFromPeople = false;   // thread was opened by tapping a student on the People tab
        async function openClassMsgFromPeople(studentId){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls || cls.role !== 'teacher' || !studentId) return;
          if (!classMsgMyId) { try { const me = await getCachedAuthUser(); if (me) classMsgMyId = me.id; } catch (e) {} }
          classMsgFromPeople = true;
          // Remember which People tab (Moderators / Members / Requests) was open and how far it was scrolled
          try {
            const ovEl = document.getElementById('overlay');
            const sc = ovEl && ovEl.querySelector('.overflow-y-auto');
            const onBtn = ovEl && ovEl.querySelector('[data-people-tab].on');
            classPeopleReturn = { scroll: sc ? sc.scrollTop : 0, tab: onBtn ? onBtn.getAttribute('data-people-tab') : null };
          } catch (e) { classPeopleReturn = null; }
          classMsgThread = studentId;
          classMsgDraft = '';
          classDetailSwitchTab('messages');
          classMsgAfterRender();
          classMsgMarkRead(currentClassId, studentId);
        }
        function classMsgBack(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (classMsgFromPeople) {
            classMsgFromPeople = false;
            classMsgThread = null;
            classMsgDraft = '';
            classDetailTab = 'people';
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = classDetailHTML();
            const ret = classPeopleReturn; classPeopleReturn = null;
            if (ov && ret) {
              const restore = () => {
                const btn = ret.tab ? ov.querySelector('[data-people-tab="' + ret.tab + '"]') : null;
                if (btn && !btn.classList.contains('on')) classPeopleTab(btn, ret.tab);
                const sc = ov.querySelector('.overflow-y-auto');
                if (sc) sc.scrollTop = ret.scroll || 0;
              };
              restore();
              requestAnimationFrame(restore);   // once more after layout / avatars settle
            }
            return;
          }
          if (cls && cls.role === 'teacher' && classMsgThread) {
            classMsgThread = null;
            classMsgDraft = '';
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = classDetailHTML();
            return;
          }
          classMsgThread = null;
          classMsgDraft = '';
          classSubPageBack();
        }
        async function sendClassMessage(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const inp = document.getElementById('cm-input');
          if (!cls || !inp) return;
          const text = inp.value.trim();
          if (!text) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          const me = await getCachedAuthUser();
          if (!me) return;
          classMsgMyId = me.id;
          const studentId = cls.role === 'teacher' ? classMsgThread : me.id;
          if (!studentId) return;
          inp.value = ''; classMsgDraft = '';
          if (typeof autoGrowConvoInput === 'function') autoGrowConvoInput(inp);
          const tmp = { id: 'tmp-' + Date.now(), class_id: cls.id, student_id: studentId, sender_id: me.id, text, created_at: new Date().toISOString(), read: false, _pending: true };
          (classMsgs[cls.id] || (classMsgs[cls.id] = [])).push(tmp);
          classMsgRefresh(); classMsgScrollBottom();
          try {
            const { data, error } = await sb.from('class_messages').insert({ class_id: cls.id, student_id: studentId, sender_id: me.id, text }).select().single();
            if (error) throw error;
            const list = classMsgs[cls.id];
            const exists = list.some(m => m.id === data.id);
            const i = list.indexOf(tmp);
            if (exists) { if (i !== -1) list.splice(i, 1); } else if (i !== -1) list[i] = data;
            classMsgRefresh();
            const recipient = cls.role === 'teacher' ? studentId : cls.teacherId;
            try { sendPushTo(recipient, { title: (profileData && profileData.name || 'Space message') + ' · ' + cls.name, body: text.slice(0, 120), tag: 'class-msg-' + cls.id, data: { kind: 'classMessage', classId: cls.id } }); } catch (e) {}
          } catch (e) {
            console.warn('Sending space message failed:', e);
            const list = classMsgs[cls.id] || [];
            const i = list.indexOf(tmp); if (i !== -1) list.splice(i, 1);
            classMsgRefresh();
            inp.value = text; classMsgDraft = text;
            if (typeof openAppAlertModal === 'function') openAppAlertModal("That message couldn't be sent. Please try again.");
          }
        }

        // ---- Downloadable class report (PDF with grades, ranking and graphs) ----
        async function downloadClassReport(){
          if (typeof dlCancelActive === 'function' && dlCancelActive()) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          const btns = Array.from(document.querySelectorAll('#class-report-dl-btn, .class-report-dl'));
          const labels = btns.map(b => b.innerHTML);
          const prog = (typeof dlProgressStart === 'function') ? dlProgressStart(btns) : { to(){}, finish: async () => {}, stop(){} };
          try {
            if (typeof loadJsPdfLib !== 'function') throw new Error('PDF library unavailable');
            const jsPDF = await loadJsPdfLib();
            prog.to(40);
            if (typeof loadColmeakPdfFont === 'function') await loadColmeakPdfFont();
            prog.to(75);
            await new Promise(r => setTimeout(r, 80));
            if (prog.cancelled) return;
            buildClassReportPdf(jsPDF, cls);
            await prog.finish();
          } catch (e) {
            prog.stop();
            console.warn('Space report PDF failed:', e);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't prepare your PDF. Check your connection and try again.");
          } finally {
            // the shared download helper puts the buttons back
          }
        }

        function buildClassReportPdf(jsPDF, cls){
          const isTeacher = cls.role === 'teacher';
          const A = classAnalytics(cls);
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
          const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
          const fill = h => doc.setFillColor(...rgb(h));
          const stroke = h => doc.setDrawColor(...rgb(h));
          const color = h => doc.setTextColor(...rgb(h));
          const font = (size, bold, display) => { doc.setFont(typeface(display), bold ? 'bold' : 'normal'); doc.setFontSize(size); };
          const ensure = h => { if (y + h > BOTTOM) { doc.addPage(); y = 18; } };
          const clip = (s, w) => { const t = doc.splitTextToSize(txt(s), w); return t[0] || ''; };
          const C = CLS_COLORS;

          // ---- header: plain background, centered title (same layout as My Activity) ----
          const X = isTeacher ? classExtras(cls, A) : null;
          const R = isTeacher ? null : classMyReport(cls);
          const S = isTeacher ? null : classStudentExtras(cls, R, A);
          color('#000000'); font(32, true, true); doc.text('CLASS REPORT', PW / 2, 24, { align: 'center' });
          const who = [txt(cls.name + (cls.section ? ' - ' + cls.section : '')), isTeacher ? '' : txt(profileData && profileData.name)].filter(Boolean).join('  ·  ');
          color('#000000'); font(11, false, true);
          if (who) doc.text(clip(who, CW), PW / 2, 33, { align: 'center' });
          color('#6b7280'); font(9, false);
          doc.text('Generated ' + new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }), PW / 2, 40, { align: 'center' });

          // ---- one short paragraph about this class and this document, before the numbers and
          // charts ----
          const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
          const intro = isTeacher
            ? (`This Space Report is a summary of how ${cls.name} is going on Stittch: who has joined, the tasks you have posted, how members are scoring, who is handing work in, and how much the space talks and meets. `
              + `${cls.name} has ${plural(A.joined.length, 'member')} who have joined and ${plural(A.work.length, 'piece')} of work`
              + (A.average !== null ? `, with a space average of ${A.average}%${A.ranked.length ? ' and ' + A.ranked[0].name + ' at the top with ' + A.ranked[0].overall + '%' : ''}. ` : ', and nothing has been graded yet. ')
              + `This document is a snapshot saved on the date above, so every number reflects the space at that moment and will change as you keep moderating.`)
            : (`This Space Report is a summary of your own results in ${cls.name} on Stittch: what you have handed in, how you scored on each item, and how you compare with the rest of the space. `
              + `You have handed in ${R.submitted} of ${R.total} assignment${R.total === 1 ? '' : 's'} and quizzes`
              + (R.overall !== null ? `, with an overall score of ${R.overall}%${A.average !== null ? ' against a space average of ' + A.average + '%' : ''}. ` : ', and nothing has been graded yet. ')
              + `This document is a snapshot saved on the date above, so every number reflects your results at that moment.`);
          color('#4b5563'); font(9, false);
          const introLines = doc.splitTextToSize(txt(intro), CW);
          doc.text(introLines, M, 51, { lineHeightFactor: 1.5 });
          y = 51 + introLines.length * 5.2 + 5;

          const pdfCard = { page: 0, y: 0 };
          const endCard = () => { if (pdfCard.page && pdfCard.page === doc.getNumberOfPages()) { stroke('#e5e7eb'); doc.setLineWidth(0.3); doc.roundedRect(M - 3, pdfCard.y, CW + 6, y - pdfCard.y + 1, 3, 3, 'S'); } pdfCard.page = 0; };
          const startCard = () => { pdfCard.page = doc.getNumberOfPages(); pdfCard.y = y - 5; };
          const section = (hex, title, sub, need) => {
            endCard(); y += 6; ensure(need || 50); startCard();
            color('#000000'); font(12.5, true, true); doc.text(txt(title), M, y + 2.6); y += 7;
            if (sub) { color('#9ca3af'); font(8.5, false); doc.text(txt(sub), M, y + 1); y += 5; }
            y += 3;
          };
          const para = t => { color('#4b5563'); font(9, false); const l = doc.splitTextToSize(txt(t), CW); doc.text(l, M, y + 2, { lineHeightFactor: 1.5 }); y += l.length * 5 + 3; };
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
          const bars = (items, h, max) => {
            h = h || 34; ensure(h + 18);
            const mx = max || Math.max(1, ...items.map(i => i.value)), n = items.length, slot = CW / n, bw = Math.min(14, slot * 0.55);
            stroke('#e5e7eb'); doc.setLineWidth(0.25); doc.line(M, y + 5 + h, M + CW, y + 5 + h);
            items.forEach((it, i) => {
              const bh = it.value ? Math.max(1.5, it.value / mx * h) : 0.8, x = M + i * slot + (slot - bw) / 2;
              fill(it.value ? (it.color || C.sky) : '#e5e7eb'); doc.roundedRect(x, y + 5 + h - bh, bw, bh, 1, 1, 'F');
              if (it.value) { color('#374151'); font(7.5, true); doc.text(txt(it.display != null ? it.display : it.value), x + bw / 2, y + 3.5 + h - bh, { align: 'center' }); }
              color('#9ca3af'); font(6.5, false); doc.text(clip(it.label, slot - 1), x + bw / 2, y + h + 10, { align: 'center' });
            });
            y += h + 15;
          };
          const hbars = items => {
            items.forEach(it => {
              ensure(12);
              color('#374151'); font(9, false); doc.text(clip((it.rank ? it.rank + '. ' : '') + it.label, CW - 24), M, y + 3);
              color('#000000'); font(9, true); doc.text(txt(it.display), M + CW, y + 3, { align: 'right' });
              fill('#eef0f4'); doc.roundedRect(M, y + 5, CW, 2.4, 1.2, 1.2, 'F');
              const w = Math.max(0, Math.min(100, it.value)) / 100 * CW;
              if (w > 0) { fill(it.color || C.sky); doc.roundedRect(M, y + 5, Math.max(w, 2.4), 2.4, 1.2, 1.2, 'F'); }
              y += 11;
            });
          };
          const table = (cols, rowsData) => {
            const head = () => { color('#9ca3af'); font(7.5, true); cols.forEach(c => doc.text(txt(c.h), c.align === 'right' ? c.x + c.w : c.x, y + 3, { align: c.align || 'left' })); stroke('#e5e7eb'); doc.setLineWidth(0.25); doc.line(M, y + 5, M + CW, y + 5); y += 8; };
            ensure(16); head();
            rowsData.forEach(r => {
              if (y + 7 > BOTTOM) { doc.addPage(); y = 18; head(); }
              cols.forEach(c => {
                const v = r[c.k];
                const top = r._top;
                color(top ? '#111827' : '#374151'); font(8.5, !!top);
                doc.text(clip(v == null ? '' : v, c.w - 2), c.align === 'right' ? c.x + c.w : c.x, y + 3, { align: c.align || 'left' });
              });
              stroke('#f3f4f6'); doc.setLineWidth(0.2); doc.line(M, y + 5, M + CW, y + 5);
              y += 7;
            });
            y += 4;
          };
          const sub2 = t => { ensure(48); color('#000000'); font(9.5, true, true); doc.text(txt(t), M, y + 2); y += 7; };
          const sector = (cx, cy, r, a0, a1) => {
            const pts = [[cx, cy]], steps = Math.max(2, Math.ceil((a1 - a0) / (Math.PI / 36)));
            for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
            const rel = []; for (let i = 1; i < pts.length; i++) rel.push([pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]]);
            doc.lines(rel, pts[0][0], pts[0][1], [1, 1], 'FD', true);
          };
          const pie = (slices, emptyMsg) => {
            const live = slices.filter(s => s.value > 0), total = live.reduce((t, x) => t + x.value, 0);
            if (!total) { empty(emptyMsg || 'Nothing here yet.'); return; }
            ensure(42);
            const r = 17, cx = M + r + 2, cy = y + r + 2;
            doc.setLineWidth(0.5); stroke('#ffffff');
            if (live.length === 1) { fill(live[0].color); doc.circle(cx, cy, r, 'FD'); }
            else { let a = -Math.PI / 2; live.forEach(sl => { const a1 = a + (sl.value / total) * Math.PI * 2; fill(sl.color); sector(cx, cy, r, a, a1); a = a1; }); }
            let ly = cy - (slices.length * 7) / 2 + 3;
            slices.forEach(sl => {
              fill(sl.color); doc.circle(M + 52, ly - 1, 1.7, 'F');
              color('#374151'); font(9.5, false); doc.text(clip(sl.label, 50), M + 57, ly);
              color('#6b7280'); font(9.5, true); doc.text(sl.value + '  (' + Math.round(sl.value / total * 100) + '%)', M + CW, ly, { align: 'right' });
              ly += 7;
            });
            y += r * 2 + 8;
          };
          const lines = (lbls, series, h) => {
            h = h || 34; ensure(h + 22);
            const all = series.flatMap(sr => sr.values), max = Math.max(1, ...all), n = lbls.length;
            const x0 = M + 6, w = CW - 10, y0 = y + 4, base = y0 + h;
            stroke('#e5e7eb'); doc.setLineWidth(0.25);
            [0, 0.5, 1].forEach(f => doc.line(M, base - f * h, M + CW, base - f * h));
            color('#9ca3af'); font(7, false); doc.text(String(max), M, y0 - 1);
            const xAt = i => n === 1 ? x0 + w / 2 : x0 + i * w / (n - 1), yAt = v => base - (v / max) * h;
            series.forEach(sr => {
              stroke(sr.color); doc.setLineWidth(0.9);
              for (let i = 1; i < n; i++) doc.line(xAt(i - 1), yAt(sr.values[i - 1]), xAt(i), yAt(sr.values[i]));
              fill(sr.color); sr.values.forEach((v, i) => doc.circle(xAt(i), yAt(v), 1.1, 'F'));
            });
            color('#9ca3af'); font(7, false); lbls.forEach((l, i) => doc.text(txt(l), xAt(i), base + 5, { align: 'center' }));
            y = base + 8;
            if (series.length > 1) {
              let lx = M; font(8, false);
              series.forEach(sr => { fill(sr.color); doc.circle(lx + 1.5, y + 0.8, 1.5, 'F'); color('#4b5563'); doc.text(txt(sr.name), lx + 5, y + 2); lx += 8 + doc.getTextWidth(txt(sr.name)) + 6; });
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
          const listRows = (rows, accent) => {
            rows.forEach(r => {
              ensure(10);
              color('#374151'); font(9.5, true); doc.text(clip(r.title, CW - 50), M, y + 3);
              if (r.sub) { color('#9ca3af'); font(8, false); doc.text(clip(r.sub, CW - 50), M, y + 7.2); }
              color('#000000'); font(9.5, true); doc.text(txt(r.right), M + CW, y + 3, { align: 'right' });
              stroke('#f3f4f6'); doc.setLineWidth(0.2); doc.line(M, y + (r.sub ? 9.6 : 6), M + CW, y + (r.sub ? 9.6 : 6));
              y += r.sub ? 11 : 8;
            });
            y += 2;
          };

          const gc = { A: C.green, B: C.sky, C: C.amber, D: '#f97316', F: C.red };
          if (isTeacher) {
            tiles([
              { v: A.joined.length, l: 'Members joined', c: C.sky },
              { v: A.average !== null ? A.average + '%' : '--', l: 'Space average', c: C.green },
              { v: A.completion !== null ? A.completion + '%' : '--', l: 'Work handed in', c: C.amber },
              { v: A.work.length, l: 'Tasks posted', c: C.purple },
            ]);

            section(C.sky, 'Who joined', 'Members in the space compared with people still to join', 50);
            pie([
              { label: 'Joined', value: A.joined.length, color: C.sky },
              { label: 'Invited, not joined', value: A.invited.length, color: C.amber },
              { label: 'Join requests', value: A.requests, color: C.purple },
            ], 'Nobody has joined yet.');

            if (X.W) {
              section(C.blue, 'Space activity', 'Announcements and calls, last 8 weeks', 90);
              bars(X.W.labels.map((l, i) => ({ label: l, value: X.W.ann[i], color: C.blue })), 32);
              sub2('Call minutes per week');
              lines(X.W.labels, [{ name: 'Call minutes', color: C.green, values: X.W.calls }], 30);
            }

            section(C.amber, 'Tasks posted', 'What has been posted so far', 60);
            bars([
              { label: 'Assign.', value: A.byType.assignment, color: C.sky },
              { label: 'Quiz', value: A.byType.quiz, color: C.purple },
              { label: 'Question', value: A.byType.question, color: C.cyan },
              { label: 'Poll', value: A.byType.poll, color: C.amber },
              { label: 'Material', value: A.byType.material, color: C.green },
            ], 32);

            section(C.green, 'Handed in vs missing', 'Turn-ins across every member and every assignment or quiz', 50);
            pie([
              { label: 'Handed in', value: A.done, color: C.green },
              { label: 'Missing', value: Math.max(0, A.possible - A.done), color: C.amber },
            ], 'Nothing to hand in yet.');

            section(C.amber, 'Who is leading the space', 'Ranked by overall average on graded assignments and quizzes', 40);
            if (!A.ranked.length) empty('Nobody has a graded score yet.');
            else {
              const medal = ['#f59e0b', '#9ca3af', '#b45309'];
              A.ranked.slice(0, 3).forEach((r, i) => {
                ensure(12);
                fill(medal[i]); doc.circle(M + 3.5, y + 4, 3.5, 'F');
                color('#ffffff'); font(9, true); doc.text(String(i + 1), M + 3.5, y + 5.2, { align: 'center' });
                color('#111827'); font(10.5, true); doc.text(clip(r.name, CW - 40), M + 11, y + 5);
                color('#000000'); font(10.5, true); doc.text(r.overall + '%', M + CW, y + 5, { align: 'right' });
                y += 11;
              });
              y += 3;
            }

            section(C.blue, 'Grades by member', 'Every member, highest first', 40);
            const tableRows = A.ranked.map((r, i) => ({ rank: i + 1, name: r.name, avg: r.overall + '%', grade: classGradeLetter(r.overall), done: r.submitted + '/' + r.total, _top: i === 0 }))
              .concat(A.unranked.map(r => ({ rank: '-', name: r.name, avg: '--', grade: '-', done: r.submitted + '/' + r.total })));
            if (!tableRows.length) empty('No members have joined yet.');
            else table([
              { k: 'rank', h: 'RANK', x: M, w: 14 },
              { k: 'name', h: 'STUDENT', x: M + 14, w: CW - 14 - 70 },
              { k: 'avg', h: 'AVERAGE', x: M + CW - 70, w: 22, align: 'right' },
              { k: 'grade', h: 'GRADE', x: M + CW - 46, w: 20, align: 'right' },
              { k: 'done', h: 'HANDED IN', x: M + CW - 24, w: 24, align: 'right' },
            ], tableRows);

            section(C.purple, 'Grade distribution', 'Members per grade (A 80+, B 70+, C 60+, D 50+, F below 50)', 60);
            bars(['A', 'B', 'C', 'D', 'F'].map(g => ({ label: g, value: A.dist[g], color: gc[g] })), 32);
            sub2('Every member, plotted (higher = better average, gold = top member)');
            scatter(X.pts, 'Lowest', 'Highest', 'Members will be plotted here once they have graded work.');

            if (A.perItem.length) {
              section(C.sky, 'Average score by task', null, 40);
              hbars(A.perItem.slice(0, 20).map(i => ({ label: i.title, value: i.avg, display: i.avg + '%', color: C.sky })));
            }
            if (X.typeRows.length > 1) {
              section(C.cyan, 'Average by kind of work', 'Quizzes, questions and assignments compared', 40);
              hbars(X.typeRows);
            }

            section(C.red, 'Interactions', 'How members engaged with the space', 60);
            bars([
              { label: 'Comments', value: A.comments, color: C.sky },
              { label: 'Turn-ins', value: A.submissions, color: C.green },
              { label: 'Quiz tries', value: A.quizAttempts, color: C.purple },
              { label: 'Poll votes', value: A.pollVotes, color: C.amber },
            ], 32);

            section(C.green, 'Calls', 'Live sessions and calls', 40);
            tiles([
              { v: A.callLog.length, l: 'Calls held', c: C.green },
              { v: classFmtDuration(A.callSeconds), l: 'Total call time', c: C.sky },
              { v: A.upcoming, l: 'Scheduled', c: C.amber },
            ]);

            if (X.attention.length) {
              section(C.red, 'Worth a check-in', 'Members under 60% or with nothing handed in', 40);
              listRows(X.attention.map(r => ({ title: r.name, right: r.note })), C.red);
            }
            if (X.poll) {
              section(C.amber, 'Latest poll', txt(X.poll.title || 'Poll') + '  -  ' + plural(X.pollTotal, 'vote'), 40);
              if (X.pollTotal) hbars(X.pollRows); else empty('No votes yet.');
            }
          } else {
            tiles([
              { v: R.overall !== null ? R.overall + '%' : '--', l: 'My overall score', c: C.sky },
              { v: A.average !== null ? A.average + '%' : '--', l: 'Space average', c: C.gray },
              { v: R.submitted + '/' + R.total, l: 'Work handed in', c: C.green },
              { v: R.graded, l: 'Items graded', c: C.purple },
            ]);

            section(C.amber, 'Where I stand', 'Compared with the rest of the space', 40);
            tiles([
              { v: S.rank ? S.rank + ' of ' + A.ranked.length : '--', l: 'My rank', c: C.amber },
              { v: R.overall !== null ? classGradeLetter(R.overall) : '--', l: 'My grade', c: C.sky },
              { v: S.best !== null ? S.best + '%' : '--', l: 'Best score', c: C.green },
              { v: S.worst !== null ? S.worst + '%' : '--', l: 'Lowest score', c: C.red },
            ]);

            section(C.green, 'My progress', 'Handed in compared with still to do', 50);
            pie([
              { label: 'Handed in', value: R.submitted, color: C.green },
              { label: 'Not yet', value: Math.max(0, R.total - R.submitted), color: C.amber },
            ], 'No assignments or quizzes yet.');

            section(C.sky, 'My scores', 'Percent on each graded item', 60);
            if (!S.scored.length) empty('Your graded work will show up here.');
            else bars(S.scored.slice(-10).map(i => ({ label: i.title, value: i.percent, display: i.percent + '%', color: C.sky })), 34, 100);

            if (S.recent.length >= 2) {
              section(C.blue, 'Me and the space, item by item', 'Items in order, oldest to newest', 60);
              lines(S.recent.map((_, i) => String(i + 1)), [
                { name: 'Me', color: C.sky, values: S.recent.map(i => i.percent) },
                { name: 'Space average', color: C.gray, values: S.recent.map(i => i.classAvg != null ? i.classAvg : 0) },
              ], 34);
            }

            section(C.purple, 'What I have handed in', 'By kind of work', 50);
            pie(S.typeSlices, 'Nothing handed in yet.');

            if (R.overall !== null && A.average !== null) {
              section(C.cyan, 'Me and the space', null, 30);
              hbars([{ label: 'You', value: R.overall, display: R.overall + '%', color: C.sky }, { label: 'Space average', value: A.average, display: A.average + '%', color: C.gray }]);
            }

            if (S.todo.length) {
              section(C.amber, 'Still to do', 'Not handed in yet', 30);
              listRows(S.todo.map(i => ({ title: i.title, sub: i.type + (i.due ? '  -  Due ' + i.due : ''), right: 'To do' })), C.amber);
            }

            section(C.red, 'My tasks', 'Every assignment and quiz', 40);
            if (!R.items.length) empty('Nothing has been assigned yet.');
            else table([
              { k: 'title', h: 'TITLE', x: M, w: CW - 90 },
              { k: 'type', h: 'TYPE', x: M + CW - 90, w: 24 },
              { k: 'due', h: 'DUE', x: M + CW - 66, w: 24 },
              { k: 'status', h: 'SCORE', x: M + CW - 42, w: 42, align: 'right' },
            ], R.items.map(i => ({ title: i.title, type: i.type, due: i.due || '--', status: i.status })));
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
              doc.addImage('data:image/png;base64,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', 'PNG', M, PH - 9 - 0.95 - LH * 0.52, LW, LH, 'stitch-logo', 'FAST');
              doc.text('-  Space Report', M + LW + 1.5, PH - 9);
            } catch (e) {
              doc.text('Stittch  -  Space Report', M, PH - 9);
            }
            doc.text('Page ' + i + ' of ' + pages, PW - M, PH - 9, { align: 'right' });
          }
          const slug = txt(cls.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'space';
          doc.save((isTeacher ? 'class-report-' : 'my-class-report-') + slug + '-' + new Date().toISOString().slice(0, 10) + '.pdf');
        }

        function classDashboardTabHTML(cls){
          const totalStudents = cls.students.length;
          const totalClasswork = cls.classwork.length;
          const totalAnnouncements = cls.announcements.length;
          const totalCoTeachers = (cls.coTeachers || []).length;
          const A = classAnalytics(cls);
          const C = CLS_COLORS;
          // One white card per topic: a title, the running total, and a graph
          const card = (title, total, sub, tab, graph) => `
            <div onclick="classDetailSwitchTab('${tab}')" class="bg-white rounded-3xl p-5 shadow-sm cursor-pointer fc-panel" style="margin-bottom:16px;">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:${sub ? '2px' : '12px'};">
                <div class="font-semibold text-base text-gray-800">${title}</div>
                <div class="font-bold font-display" style="font-size:24px;line-height:1;color:${C.sky};">${total}</div>
              </div>
              ${sub ? `<div class="text-xs text-gray-400" style="margin:0 0 14px;">${sub}</div>` : ''}
              ${graph}
            </div>`;

          const studentsGraph = classPieHTML([
            { label: 'Joined', value: A.joined.length, color: C.sky },
            { label: 'Invited, not joined', value: A.invited.length, color: C.amber },
            { label: 'Join requests', value: A.requests, color: C.purple },
          ], 'Nobody has joined yet.');

          const classworkGraph = totalClasswork
            ? classBarsHTML([
                { label: 'Assign.', value: A.byType.assignment, color: C.sky },
                { label: 'Quiz', value: A.byType.quiz, color: C.purple },
                { label: 'Question', value: A.byType.question, color: C.cyan },
                { label: 'Poll', value: A.byType.poll, color: C.amber },
                { label: 'Material', value: A.byType.material, color: C.green },
              ])
            : classNoDataHTML('Nothing has been posted yet.', 'bars');

          const W = (typeof classWeeklyData === 'function') ? classWeeklyData(cls) : null;
          const announcementsGraph = (W && typeof insightsBarChartHTML === 'function' && totalAnnouncements)
            ? insightsBarChartHTML(W.labels, W.ann, C.pink)
            : classNoDataHTML('No announcements yet.', 'bars');

          const peopleGraph = classPieHTML([
            { label: 'Members', value: totalStudents, color: C.sky },
            { label: 'Co-moderators', value: totalCoTeachers, color: C.purple },
            { label: 'Space owner', value: 1, color: C.green },
          ], 'No people yet.');

          return `
            <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-3">Overview</div>
            ${card('Members', totalStudents, 'Who has joined and who is still to join', 'people', studentsGraph)}
            ${card('Tasks', totalClasswork, 'What you have posted, by type', 'classwork', classworkGraph)}
            ${card('Announcements', totalAnnouncements, 'Posted in the last 8 weeks', 'stream', announcementsGraph)}
            ${card('Co-moderators', totalCoTeachers, 'Moderating team compared with members', 'people', peopleGraph)}
          `;
        }

        // ---- Class stream tab (announcements + comments) ----
        function formatClassStreamTime(item){
          if (item.createdAt) return formatNotifTime(item.createdAt);
          return item.time || 'now';
        }

        let classStreamTimeTickInterval = null;
        function startClassStreamTimeTicker(){
          if (classStreamTimeTickInterval) return;
          classStreamTimeTickInterval = setInterval(() => {
            const cls = (typeof myClasses !== 'undefined') ? myClasses.find(c => c.id === currentClassId) : null;
            if (!cls) return;
            document.querySelectorAll('[data-announcement-time]').forEach(el => {
              const a = cls.announcements.find(x => x.id === el.getAttribute('data-announcement-time'));
              if (a) el.textContent = formatClassStreamTime(a);
            });
            document.querySelectorAll('[data-comment-time]').forEach(el => {
              const [announcementId, commentId] = el.getAttribute('data-comment-time').split(':');
              const a = cls.announcements.find(x => x.id === announcementId);
              const c = a && (a.comments || []).find(x => x.id === commentId);
              if (c) {
                el.innerHTML = `<span class="font-semibold text-gray-700">${escapeHtml(streamCommentAuthor(c).name)}</span> · ${formatStreamCommentTime(c)}`;
              }
            });
          }, 30000);
        }

        function toggleStreamPostMenu(id, ev){
          try { if (ev) ev.stopPropagation(); } catch (e) {}
          document.querySelectorAll('[id^="ann-menu-"]').forEach(el => { if (el.id !== 'ann-menu-' + id) el.classList.add('hidden'); });
          const m = document.getElementById('ann-menu-' + id);
          if (m) m.classList.toggle('hidden');
          if (!window._annMenuCloser) {
            window._annMenuCloser = true;
            document.addEventListener('click', () => { document.querySelectorAll('[id^="ann-menu-"]').forEach(el => el.classList.add('hidden')); });
          }
        }

        function classStreamTabHTML(cls){
          startClassStreamTimeTicker();
          return `
            ${classLecturesListHTML(cls)}
            ${cls.announcements.length ? '' : `<div class="flex gap-2 mb-6">
              <button onclick="openNewAnnouncementOverlay()" class="flex-1 flex items-center justify-center gap-2 rounded-full py-3 font-semibold text-sm text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">New announcement</button>
            </div>`}
            ${cls.announcements.length ? cls.announcements.map(a => `
              <div class="flat-post bg-white rounded-3xl p-4 mb-3 shadow-sm">
                ${a.repostOf ? `
                <div class="flex items-center gap-1.5 text-xs font-semibold text-gray-400 mb-2.5">
                  ${Icon('repost','w-3.5 h-3.5')} ${escapeHtml(a.repostedByName || 'You')} reposted
                </div>` : ''}
                <div class="flex items-center gap-3 mb-2.5">
                  <span class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${classTeacherAvatarHTML(cls,'w-5 h-5')}</span>
                  <div class="min-w-0">
                    <div class="font-semibold text-sm text-gray-800 truncate">${classTeacherDisplayName(cls)}</div>
                    <div class="text-xs text-gray-400" data-announcement-time="${a.id}">${formatClassStreamTime(a)}</div>
                  </div>
                  ${cls.role === 'teacher' ? `
                  <div class="ml-auto relative flex-shrink-0">
                    <button onclick="toggleStreamPostMenu('${a.id}', event)" title="More" class="w-9 h-9 rounded-full flex items-center justify-center text-gray-500">${Icon('dots','w-5 h-5')}</button>
                    <div id="ann-menu-${a.id}" class="hidden absolute right-0 bg-white rounded-2xl py-1.5 z-20" style="top:100%;min-width:132px;box-shadow:0 10px 30px rgba(15,23,42,0.16);border:1px solid rgba(0,0,0,0.05);">
                      <button onclick="deleteClassAnnouncement('${a.id}')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-left" style="color:#dc2626;">${Icon('trash','w-4 h-4')} <span style="white-space:nowrap;">Delete</span></button>
                    </div>
                  </div>` : ''}
                </div>
                <div class="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap mb-3">${escapeHtml(a.text)}</div>
                ${announcementAttachmentsDisplayHTML(a)}
                <div class="flex items-center gap-4 mb-3">
                  <button onclick="repostAnnouncement('${a.id}')" id="announcement-repost-${a.id}" class="flex items-center gap-1.5 font-semibold text-xs" style="color:${(a.repostCount > 0) ? '#1E90FF' : '#6b7280'};">
                    ${Icon('repost','w-4 h-4')} ${a.repostCount > 0 ? `Reposted${a.repostCount > 1 ? ' (' + a.repostCount + ')' : ''}` : 'Repost'}
                  </button>
                </div>
                ${streamAnnouncementCommentsHTML(a)}
              </div>`).join('') + `<div style="height:60px;"></div>
            <button onclick="openNewAnnouncementOverlay()" title="New announcement" class="fixed flex items-center justify-center text-white rounded-2xl z-30" style="right:1.25rem;bottom:calc(1.25rem + env(safe-area-inset-bottom, 0px));width:2.5rem;height:2.5rem;background:rgba(30,144,255,0.85);box-shadow:0 8px 18px rgba(30,144,255,0.38),0 3px 8px rgba(0,0,0,0.22);">${IconBold('plus','w-5 h-5')}</button>` : ''}`;
        }

        function announcementAttachmentsDisplayHTML(a){
          if (!a.attachments || !a.attachments.length) return '';
          const images = a.attachments.filter(f => isImageAttachmentFile(f));
          const files = a.attachments.filter(f => !isImageAttachmentFile(f));
          return `
            ${images.length ? `
            <div class="flex items-center gap-2 overflow-x-auto pb-1 mb-3">
              ${images.map(f => `
                <img alt="Post image" src="${escapeHtml(f.url)}" onclick="openClassworkImage('${escapeHtml(f.url)}')" class="rounded-xl object-cover flex-shrink-0 cursor-pointer" style="width:96px;height:96px;">`).join('')}
            </div>` : ''}
            ${files.length ? `
            <div class="flex items-center gap-2 overflow-x-auto pb-1 mb-3">
              ${files.map(f => `
                <a href="${escapeHtml(f.url)}" target="_blank" rel="noopener" class="flex items-center gap-1.5 bg-gray-100 rounded-full pl-1 pr-3 py-1 flex-shrink-0 text-inherit">
                  <span class="w-6 h-6 rounded-full bg-white flex items-center justify-center text-gray-600 flex-shrink-0">${Icon('doc','w-3.5 h-3.5')}</span>
                  <span class="text-xs font-semibold text-gray-700 truncate" style="max-width:140px;">${escapeHtml(f.name)}</span>
                </a>`).join('')}
            </div>` : ''}`;
        }

        // Who wrote a reply: their own name and picture (saved with the reply), never the viewer's.
        // "You" is only shown on the viewer's own replies.
        function streamCommentAuthor(c){
          let me = null;
          try { me = (_cachedAuthUser && _cachedAuthUser.id) || null; } catch (e) {}
          if (c.userId && me && c.userId === me) return { name: 'You', photo: (typeof profileData !== 'undefined' && profileData.photo) || null };
          const cached = c.userId && ((typeof classStudentProfiles !== 'undefined' && classStudentProfiles[c.userId]) || (typeof classTeacherProfiles !== 'undefined' && classTeacherProfiles[c.userId]));
          const savedName = (c.name && c.name !== 'You' && c.name !== 'Member' && c.name !== 'Space member') ? c.name : '';
          // Last resort before the profile has loaded: the name on the space's own member list
          let rosterName = '';
          try { const cl = (typeof myClasses !== 'undefined') && myClasses.find(x => x.id === currentClassId); const st = cl && c.userId && (cl.students || []).find(x => x.id === c.userId); if (st && st.name && st.name !== 'Member' && st.name !== 'Space member') rosterName = st.name; } catch (e) {}
          return { name: (cached && cached.name) || savedName || rosterName || (c.username ? c.username : 'Member'), photo: (cached && cached.photo) || c.photo || null };
        }
        // Replies show how long ago for the first hour, then the actual time of day (or the date)
        function formatStreamCommentTime(c){
          const ts = c && c.createdAt;
          if (!ts) return (c && c.time) || '';
          const diff = Math.floor((Date.now() - ts) / 60000);
          if (diff < 1) return 'now';
          if (diff < 60) return diff + 'm';
          const d = new Date(ts), n = new Date();
          const clock = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          if (d.toDateString() === n.toDateString()) return clock;
          const y = new Date(n); y.setDate(n.getDate() - 1);
          if (d.toDateString() === y.toDateString()) return 'Yesterday, ' + clock;
          return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + clock;
        }

        function streamAnnouncementCommentsHTML(a){
          const comments = a.comments || [];
          // Anyone still showing as 'Member' gets their profile fetched, then the stream redraws
          try {
            if (comments.some(c => c && c.userId && streamCommentAuthor(c).name === 'Member')) {
              const _cl = myClasses.find(x => x.id === currentClassId);
              if (_cl) setTimeout(() => loadClassStudentProfiles(_cl), 0);
            }
          } catch (e) {}
          return `
            <div class="border-t border-gray-100 pt-3">
              ${comments.length ? `
                <div class="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Space comments</div>
                <div class="space-y-2.5 mb-3">
                  ${comments.map(c => { const au = streamCommentAuthor(c); return `
                    <div class="flex items-start gap-2.5">
                      <span class="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${avatarMediaHTML(au.photo, 'user', 'w-3.5 h-3.5')}</span>
                      <div class="min-w-0">
                        <div class="text-xs text-gray-400" data-comment-time="${a.id}:${c.id || ''}"><span class="font-semibold text-gray-700">${escapeHtml(au.name)}</span> · ${formatStreamCommentTime(c)}</div>
                        <div class="text-sm text-gray-700 leading-snug">${escapeHtml(c.text)}</div>
                      </div>
                    </div>`; }).join('')}
                </div>` : ''}
              <div class="flex items-end gap-2">
                <textarea id="stream-comment-input-${a.id}" placeholder="Add space comment" rows="1" oninput="this.style.height='auto'; this.style.height=this.scrollHeight+'px';" onkeydown="if(event.key==='Enter' && !event.shiftKey){ event.preventDefault(); addStreamComment('${a.id}'); }" class="flex-1 min-w-0 bg-gray-100 rounded-3xl px-4 py-2 text-sm resize-none overflow-hidden" style="max-height:140px;"></textarea>
                <button onclick="addStreamComment('${a.id}')" class="w-8 h-8 rounded-full flex items-center justify-center text-white flex-shrink-0" style="background:rgba(30,144,255,.72);">${Icon('send','w-4 h-4')}</button>
              </div>
            </div>`;
        }

        // Reposting an announcement duplicates it back to the top of the class stream (marked with
        // a small "reposted" badge, like sharing a post again) so it visibly shows up again for
        function repostAnnouncement(announcementId){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          const a = (cls.announcements || []).find(x => x.id === announcementId);
          if (!a) return;
          const repostEntry = {
            id: 'a-' + Date.now() + Math.random().toString(36).slice(2, 6),
            text: a.text,
            attachments: a.attachments ? a.attachments.slice() : undefined,
            createdAt: Date.now(),
            comments: [],
            repostOf: a.id,
            repostedByName: (typeof profileData !== 'undefined' && profileData.name) ? profileData.name : 'You',
          };
          cls.announcements.unshift(repostEntry);
          const post = PostsAPI.create({
            avatarIcon:'bell', avatarBg:'bg-blue-50', name:classTeacherDisplayName(cls),
            meta: cls.name + ' · Announcement', tag:'Announcement', tagClass:`bg-blue-50 text-[${NAVY}]`,
            timeAgo:'Just now',
            body: a.text, mediaHtml:null,
            reposts:1, reposted:true
          });
          a.repostCount = (a.repostCount || 0) + 1;
          if (!a.repostFeedIds) a.repostFeedIds = [];
          post.then(p => { if (p) a.repostFeedIds.push(p.id); });
          document.getElementById('overlay').innerHTML = classDetailHTML();
          renderFeed();
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          queueSaveClassRemote(cls);
        }

        // ---- Delete announcement (teacher only) ----
        let deleteAnnouncementPendingId = null;
        function deleteClassAnnouncement(announcementId){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          const a = (cls.announcements || []).find(x => x.id === announcementId);
          if (!a) return;
          deleteAnnouncementPendingId = announcementId;
          openLeaveClassModal(confirmDeleteClassAnnouncement, 'Delete this announcement?', 'This will remove it from the space stream for everyone. This cannot be undone.', 'trash');
        }
        function confirmDeleteClassAnnouncement(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const announcementId = deleteAnnouncementPendingId;
          deleteAnnouncementPendingId = null;
          if (!cls || !announcementId) return;
          const idx = (cls.announcements || []).findIndex(x => x.id === announcementId);
          if (idx === -1) return;
          const [removed] = cls.announcements.splice(idx, 1);
          // Also remove any feed posts that were created by reposting this announcement.
          if (removed) {
            if (removed.repostFeedIds && removed.repostFeedIds.length) {
              removed.repostFeedIds.forEach(id => PostsAPI.remove(id));
            } else if (removed.repostFeedId) {
              PostsAPI.remove(removed.repostFeedId);
            }
          }
          document.getElementById('overlay').innerHTML = classDetailHTML();
          renderFeed();
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          queueSaveClassRemote(cls);
        }

        function addStreamComment(announcementId){
          if (!requireCompleteProfile()) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          const a = cls.announcements.find(x => x.id === announcementId);
          if (!a) return;
          const input = document.getElementById('stream-comment-input-' + announcementId);
          const text = input ? input.value.trim() : '';
          if (!text) return;
          if (!a.comments) a.comments = [];
          let _myUid = null; try { _myUid = (_cachedAuthUser && _cachedAuthUser.id) || null; } catch (e) {}
          const _myPhoto = (typeof profileData !== 'undefined' && typeof profileData.photo === 'string' && /^https?:/i.test(profileData.photo)) ? profileData.photo : null;
          a.comments.push({ id: 'c-' + Date.now() + Math.random().toString(36).slice(2, 6), userId: _myUid, name: (typeof profileData !== 'undefined' && (profileData.name || profileData.username)) || 'Member', username: (typeof profileData !== 'undefined' && profileData.username) || '', photo: _myPhoto, text, createdAt: Date.now() });
          if (input) { input.value = ''; input.style.height = 'auto'; }
          document.getElementById('overlay').innerHTML = classDetailHTML();
          queueSaveClassRemote(cls);
        }


        // ---- Live sessions on a course: a course acts like a "virtual space" for the call ----
        // Live-session call code is keyed by a space id. A course session uses "course:<courseId>"
        // and these helpers give it a space-like object, so calling and ending work the same.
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
          });
          courseVClassCache[courseId] = v;
          return v;
        }
        function lectureClassById(id){
          if (!id) return null;
          const real = (typeof myClasses !== 'undefined') ? myClasses.find(c => c.id === id) : null;
          if (real) return real;
          if (String(id).indexOf('course:') === 0) return courseVirtualClass(String(id).slice(7));
          return null;
        }
        function lectureAllClasses(){
          const out = (typeof myClasses !== 'undefined') ? myClasses.slice() : [];
          (allCourses || []).forEach(c => { if (Array.isArray(c.liveSessions) && c.liveSessions.length) { const v = courseVirtualClass(c.id); if (v) out.push(v); } });
          return out;
        }

        // ---- Live lecture list + invite links ----
        function lectureActionPillsHTML(){
          const go = '<span class="wd-act-go"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:none"><path d="M9 5l7 7-7 7"/></svg></span>';
          const card = (fn, ic, t, d) => `<button type="button" class="wd-act" onclick="${fn}"><span class="wd-act-i">${Icon(ic,'w-6 h-6')}</span><span class="wd-act-t"><b>${t}</b><small>${d}</small></span>${go}</button>`;
          return `
            <div class="flex gap-2 mb-4 lec-action-pills fc-pills">
              <button onclick="startLiveLectureNow()" class="filter-pill nowrap-pill flex-1 justify-center">${Icon('video','w-4 h-4')} Start Session</button>
              <button onclick="openScheduleLectureOverlay()" class="filter-pill nowrap-pill flex-1 justify-center">${Icon('calendar','w-4 h-4')} Schedule one</button>
            </div>
            <div class="wd-acts lec-act-cards">
              ${card('startLiveLectureNow()', 'video', 'Start Session', 'Go live with your class now')}
              ${card('openScheduleLectureOverlay()', 'calendar', 'Schedule one', 'Pick a date and time ahead')}
            </div>`;
        }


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
            pushInAppNotification('Recording saved', 'Students can now watch it from the class page.');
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
            <button onclick="playLectureRecording('${escapeHtml(c.recordingUrl)}')" class="w-full flex items-center justify-between p-3 mb-2 rounded-xl border text-left" style="font-weight:400;">
              <span style="font-weight:400;"><span style="font-weight:400;font-size:15px;">${escapeHtml(c.title || 'Live session')}</span><br><small style="font-weight:400;color:#6b7280;">${new Date(c.endedAt).toLocaleDateString()} · ${Math.round((c.seconds || 0) / 60)} min</small></span>
              <span class="text-xs" style="font-weight:400;background:#eceef2;color:#4b5563;border-radius:16px;corner-shape:squircle;padding:8px 16px;flex-shrink:0;margin-left:12px;">Watch</span>
            </button>`).join('')}</div>`;
        }

        function classLecturesListHTML(cls){
          const lectures = (cls.lectures || []).filter(l => !lectureIsExpired(l));
          if (!lectures.length) return classRecordingsListHTML(cls);
          const isTeacher = cls.role === 'teacher';
          const sorted = [...lectures].sort((a,b) => (b.status === 'live') - (a.status === 'live') || (a.date+a.time).localeCompare(b.date+b.time));
          return `
            <div class="mb-5">
              ${sorted.map(l => lectureCardHTML(l, isTeacher)).join('')}
            </div>${classRecordingsListHTML(cls)}`;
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
          const body = (l.title || 'Session') + ' · ' + cls.name;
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
                  name: cls.name || 'Your space',
                  message: `Your scheduled meeting "${l.title || 'Session'}" (${formatReminderDate(l.date)} at ${formatTime12(l.time)}) was removed because nobody joined it within a day.`,
                  classId: cls.id,
                });
              }
            });
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'classDetail' && currentClassId === cls.id) {
              const ov = document.getElementById('overlay');
              if (ov) ov.innerHTML = classDetailHTML();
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

        function lectureCardHTML(l, isTeacher){
          const isLive = l.status === 'live';
          // If you've already joined this lecture and stepped away (minimized, not ended), the
          // button swaps from "Join" to "Return" so you can hop back into the call in progress
          const isMineMinimized = liveLectureState.connected && lectureMinimized && liveLectureState.lectureId === l.id;
          // The call panel takes the blue card's place while you're in this call (and the floating
          // copy of it steps aside on this screen
          if (isLive && isMineMinimized) return lectureInlineCallPanelHTML(l);
          // Scheduled (not yet started) lectures use the same panel as the call panel above (call-
          // min-card): title + date/time on the left, action on the right, no camera icon
          if (!isLive) {
            return `
            <div class="call-min-card rounded-2xl overflow-hidden bg-white mb-3">
              <div class="flex items-center gap-3 px-4 py-3 select-none">
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-gray-900 truncate font-display">${escapeHtml(l.title)}</div>
                  <div class="text-xs text-gray-500 truncate">${formatReminderDate(l.date)} &middot; ${formatTime12(l.time)}</div>
                </div>
                ${lectureCountdownSlotHTML(l, isTeacher)}
              </div>
              ${isTeacher ? `<div class="call-min-actions flex items-center border-t border-gray-100">
                <button onclick="cancelScheduledLecture('${l.id}')" class="flex-1 py-2.5 text-xs font-semibold text-red-500" style="color:#ef4444;">Cancel meeting</button>
              </div>` : ''}
            </div>`;
          }
          // Live lecture: same white panel as the scheduled one (no blue), title + "Live now" on the
          // left, link + Join/Return on the right
          return `
            <div class="call-min-card rounded-2xl overflow-hidden bg-white mb-3" role="button" onclick="${isMineMinimized ? 'resumeLecture()' : `joinLiveLecture('${l.id}')`}" onpointerdown="this.style.transform='scale(.98)'" onpointerup="this.style.transform=''" onpointerleave="this.style.transform=''" onpointercancel="this.style.transform=''" style="cursor:pointer;transition:transform .12s ease;-webkit-tap-highlight-color:rgba(30,144,255,.12);">
              <div class="flex items-center gap-3 px-4 py-3 select-none">
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-gray-900 truncate font-display">${escapeHtml(l.title)}</div>
                  <div class="text-xs text-gray-500 truncate">Live now</div>
                </div>
                <div class="flex items-center gap-2 flex-shrink-0">
                  <button onclick="event.stopPropagation();shareLectureLink('${currentClassId}','${l.id}')" title="Share session link" class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,0.1);color:${NAVY};">${Icon('link','w-4 h-4')}</button>
                  ${isMineMinimized
                    ? `<button onclick="event.stopPropagation();resumeLecture()" class="text-xs font-bold px-3 py-2 rounded-full text-white flex-shrink-0" style="background:${NAVY};">Return</button>`
                    : `<button onclick="event.stopPropagation();joinLiveLecture('${l.id}')" class="text-xs font-bold px-3 py-2 rounded-full text-white flex-shrink-0" style="background:${NAVY};">Join</button>`}
                </div>
              </div>
            </div>`;
        }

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
            const cls = (typeof myClasses !== 'undefined' && myClasses.find(c => c.id === classId)) || null;
            openCallShareSheet({ kind: 'session', link, title: (cls && cls.name) || 'Live session' });
            return;
          }
          if (navigator.share) {
            navigator.share({ title: 'Join this session', text: "Join this live session on Stittch -- you don't need to join the space.", url: link }).catch(() => {});
          } else {
            copyLectureLink(classId, lectureId);
          }
        }

        let liveLectureState = { classId: null, lectureId: null, connected: false, seconds: 0, muted: false, camOff: false, handRaised: false, view: 'grid', screenSharing: false };

        let guestLectureMode = false;
        let pendingGuestLectureJoin = null;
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

        function renderRichText(str){
          if (!str) return '';
          // Bullets are no longer supported: a leading "- " is dropped and the line shows as plain
          // text
          return escapeHtml(str).split('\n').map(line => {
            const plain = line.replace(/^-\s+/, '');
            return plain.trim() ? `<div>${inlineRichFormat(plain)}</div>` : '<div>&nbsp;</div>';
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

        function startLiveLectureNow(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          if (!cls.lectures) cls.lectures = [];
          const lecture = { id: 'lec-' + Date.now(), title: cls.name + ' · Live Session', date: '', time: '', status: 'live' };
          cls.lectures.unshift(lecture);
          queueSaveClassRemote(cls);
          ringClassMembersForLecture(cls, lecture);
          joinLiveLecture(lecture.id);
        }

        function startScheduledLectureNow(id, classId){
          const cls = lectureClassById(classId || currentClassId);
          if (!cls) return;
          const l = (cls.lectures || []).find(x => x.id === id);
          if (!l || l.status === 'live') return;
          l.status = 'live';
          // joining uses the open class, so point at this one when the countdown ends elsewhere in
          // the app
          if (!cls.virtualCourseId && currentClassId !== cls.id) currentClassId = cls.id;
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
          incomingLectureCallChannel = sb.channel('incoming-lecture-calls:' + myId, { config: { broadcast: { self: false } } })
            .on('broadcast', { event: 'ring' }, ({ payload }) => handleIncomingLectureRing(payload))
            .subscribe();
        }

        function broadcastLectureRingToUser(userId, payload){
          const sb = getSupabaseClient();
          if (!sb || !userId) return;
          const ch = sb.channel('incoming-lecture-calls:' + userId, { config: { broadcast: { self: false } } });
          ch.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              ch.send({ type: 'broadcast', event: 'ring', payload });
              setTimeout(() => { try { sb.removeChannel(ch); } catch (e) {  } }, 1000);
            }
          });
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
              name: payload.className || 'Your space',
              message: `${payload.callerName || 'Your moderator'} started "${payload.lecture.title || 'Live Session'}"`,
              classId: payload.classId,
            });
          }
        }

        // Fetches a single class row live (used when a ring/notification references a class this
        // device hasn't loaded into myClasses yet
        async function fetchClassByIdRemote(classId){
          const sb = getSupabaseClient();
          if (!sb || !classId) return null;
          try {
            const me = await getCachedAuthUser();
            if (!me) return null;
            const { data, error } = await sb.from(CLASSES_TABLE).select('*').eq('id', classId).maybeSingle();
            if (error || !data) return null;
            return classRowToLocal(data, me.id);
          } catch (e) { return null; }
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
          let cls = myClasses.find(c => c.id === classId);
          if (!cls) {
            // Don't dead-end here: fetch the class live and join right away, so being mid-way through
            // something else
            runClassActionLoading('Joining session', 'video', async () => {
              const fetched = await fetchClassByIdRemote(classId);
              if (fetched) {
                const existingIdx = myClasses.findIndex(c => c.id === fetched.id);
                if (existingIdx !== -1) myClasses[existingIdx] = fetched; else myClasses.push(fetched);
                if (!fetched.lectures) fetched.lectures = [];
                const existingLec = fetched.lectures.find(l => l.id === lecture.id);
                if (existingLec) existingLec.status = 'live';
                else fetched.lectures.unshift(Object.assign({ status: 'live' }, lecture));
                currentClassId = classId;
                joinLiveLecture(lecture.id);
              } else {
                throw new Error("Couldn't join that space right now. Please check your connection and try again.");
              }
            });
            return;
          }
          if (!cls.lectures) cls.lectures = [];
          const existing = cls.lectures.find(l => l.id === lecture.id);
          if (existing) existing.status = 'live';
          else cls.lectures.unshift(Object.assign({ status: 'live' }, lecture));
          currentClassId = classId;
          joinLiveLecture(lecture.id);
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
            name: info.className || 'Space Session',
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
          const cls = lectureClassById(classId || currentClassId);
          if (!cls) return;
          const l = (cls.lectures || []).find(x => x.id === id);
          if (!l) return;
          // people joining a course session aren't members of a space, so they join as guests
          guestLectureMode = !!(cls.virtualCourseId && cls.role !== 'teacher');
          await connectLectureCall(cls.id, id);
        }

        async function joinLectureAsGuest(classId, lectureId){
          guestLectureMode = true;
          pendingGuestLectureJoin = null;
          await connectLectureCall(classId, lectureId);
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
                pushInAppNotification('No one else yet', 'No one else has joined this session yet. Invite them from the People tab.');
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
          const sep = raw.indexOf(':');
          if (sep === -1) return;
          const classId = raw.slice(0, sep);
          const lectureId = raw.slice(sep + 1);
          if (!classId || !lectureId) return;
          const cls = myClasses.find(c => c.id === classId);
          if (cls) {
            currentClassId = classId;
            joinLiveLecture(lectureId);
            return;
          }
          pendingGuestLectureJoin = { classId, lectureId };
          openOverlay('guestLectureJoin');
        }

        function guestLectureJoinHTML(){
          const name = (typeof profileData !== 'undefined' && profileData.name) || 'You';
          return `
            <div class="flex-1 flex flex-col items-center justify-center px-8 text-center relative" style="padding-top:var(--top-safe-pad);">
              <button onclick="cancelGuestLectureJoin()" title="Back" class="absolute w-10 h-10 rounded-full flex items-center justify-center" style="top:calc(var(--top-safe-pad) + 12px);left:16px;background:rgba(127,127,127,0.14);">${IconBold('back','w-5 h-5')}</button>
              <div class="w-16 h-16 rounded-full flex items-center justify-center mb-5" style="background:rgba(30,144,255,0.1);color:${NAVY};">${Icon('video','w-7 h-7')}</div>
              <div class="text-xl font-bold font-display mb-2">You're invited to a live session</div>
              <div class="text-sm text-gray-500 mb-6 leading-relaxed">Join as ${escapeHtml(name)}. You'll only join this session -- not the rest of the space, its roster, or its tasks.</div>
              <button onclick="submitGuestLectureJoin()" class="w-full max-w-xs font-semibold py-3 rounded-full text-white mb-3" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">Join session</button>
            </div>`;
        }

        function submitGuestLectureJoin(){
          if (!pendingGuestLectureJoin) return;
          const { classId, lectureId } = pendingGuestLectureJoin;
          joinLectureAsGuest(classId, lectureId);
        }

        function cancelGuestLectureJoin(fromPopState){
          pendingGuestLectureJoin = null;
          closeOverlay(fromPopState);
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

        function cancelScheduledLecture(id){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          cls.lectures = (cls.lectures || []).filter(l => l.id !== id);
          queueSaveClassRemote(cls);
          document.getElementById('overlay').innerHTML = classDetailHTML();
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
            currentClassId = liveLectureState.classId;
            classDetailTab = 'stream';
            // The browser already popped this overlay's history entry when the phone's back button was
            // used
            if (fromPopState) overlayHistoryPushed = false;
            openOverlay('classDetail');
            showLectureBanner();
          });
        }

        function resumeLecture(){
          if (!liveLectureState.connected) return;
          lectureMinimized = false;
          lectureSmoothSwap(() => {
            hideLectureBanner();
            removeLectureBgAudio();
            if (liveLectureState.classId) currentClassId = liveLectureState.classId;
            openOverlay('lectureCall');
            attachLectureMedia();
          });
        }

        // ---- Minimized class call: the same floating, draggable card the 1:1/group call uses
        // (#call-minimized-banner, driven by chat.js), so it stays on screen --
        function lectureInlineCallPanelHTML(l){
          const muted = liveLectureState.muted;
          return `
            <div id="lecture-inline-panel" class="call-min-card rounded-2xl overflow-hidden bg-white mb-3">
              <div onclick="resumeLecture()" class="flex items-center gap-3 px-4 py-3 select-none cursor-pointer">
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-gray-900 truncate font-display">${escapeHtml(l.title || 'Live session')}</div>
                  <div class="text-xs text-gray-500 truncate">Session in progress &middot; <span id="lecture-inline-timer">${formatCallTime(liveLectureState.seconds)}</span></div>
                </div>
                <button onclick="event.stopPropagation();lectureBannerToggleMute()" id="lecture-inline-mute-btn" title="Mute" class="call-min-mute-btn w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0">${Icon(muted ? 'micOff' : 'mic','w-4 h-4')}</button>
                <button onclick="event.stopPropagation();endLecture()" title="End call" class="w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center flex-shrink-0">${Icon('phoneHangup','w-4 h-4')}</button>
              </div>
              <div class="call-min-actions flex items-center border-t border-gray-100">
                <button onclick="event.stopPropagation();openCallNotes()" title="Notes" class="flex-1 py-2.5 flex items-center justify-center text-gray-600" style="border-right:1px solid rgba(0,0,0,0.06);">${Icon('edit','w-4 h-4')}</button>
                <button onclick="event.stopPropagation();openLectureAddPeople()" title="Add to call" class="flex-1 py-2.5 flex items-center justify-center text-gray-600">${Icon('plus','w-4 h-4')}</button>
              </div>
            </div>`;
        }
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
            notebookNotes.unshift({ id, text: trimmed, time: (cls ? cls.name + ' · ' : '') + 'Just now' });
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
          list.innerHTML = '<div class="text-sm text-gray-400 text-center py-6">Loading space members...</div>';
          const ids = lectureAddCandidateIds();
          if (!ids.length) { list.innerHTML = '<div class="text-sm text-gray-400 text-center py-6">No one else has joined this space yet.</div>'; return; }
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
              <div class="ph-av w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0">${avatarMediaHTML(pr.photo || null, 'user', 'w-5 h-5')}</div>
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
          try { sendPushTo(uid, { title: `${callerName} added you to a space call in ${cls.name}`, body: l.title || 'Live session', tag: 'lecture-' + l.id, data: { kind: 'lecture', classId: cls.id, lectureId: l.id } }); } catch (e) {}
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
          const wasGuest = guestLectureMode;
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
            if (wasGuest) { closeOverlay(); return; }
            classDetailTab = 'stream';
            openOverlay('classDetail');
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
          return `<div class="w-full h-full flex items-center justify-center"><div class="cu-avatar ph-av">${avatarMediaHTML(profileData.photo, 'user', 'w-8 h-8 text-gray-500')}</div></div>`;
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
            iAmTeacher ? 'You · Host' : 'You',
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
              ${!showVideo ? `<div class="w-full h-full flex items-center justify-center"><div class="cu-avatar ${LECTURE_TILE_COLORS[i % LECTURE_TILE_COLORS.length]}"><span class="text-white font-bold text-2xl">${escapeHtml((p.name || '?').trim().charAt(0).toUpperCase())}</span></div></div>` : ''}`;
            const badgesInner = `<div id="lecture-remote-badges-${peerId}">${lectureRemoteBadgesHTML(p)}</div>`;
            const caption = `${escapeHtml(p.name)}${p.isTeacher ? ' · Host' : ''}`;
            otherTileHTML[peerId] = lectureTileWrapperHTML(videoInner, badgesInner, caption, null, null, isSpotlight, peerId);
          });

          const mediaErr = liveLectureState.mediaError ? (/denied/i.test(liveLectureState.mediaError) ? `<button type="button" class="cu-grant" onclick="grantCameraMicAccess('lecture')">Tap to grant camera/mic access</button>` : `<div class="cu-grant cu-grant-text">${escapeHtml(liveLectureState.mediaError)}</div>`) : '';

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

        function joinLectureSignaling(lectureId){
          const sb = getSupabaseClient();
          if (!sb) return; 
          myLecturePeerId = newCallPeerId();
          lecturePresence = {};
          lecturePeerConnections = {};
          lectureRemoteStreams = {};
          lecturePendingIce = {};
          lectureRemoteDescSet = {};
          lectureChannel = sb.channel(`lecture:${lectureId}`, { config: { broadcast: { self: false }, presence: { key: myLecturePeerId } } });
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
                <div class="text-sm">${lectureIsTeacher() ? 'Present a PDF or PowerPoint to the space' : 'Loading the slides…'}</div>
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
            <div id="lecture-call-screen" class="cu-screen${isDesktopLecture ? ' lc-desk' : ''}" style="padding-top:var(--top-safe-pad);">
              <span class="cw-page" aria-hidden="true" style="display:none;"></span>
              <input type="file" id="lecture-slide-input" accept=".pdf,.pptx" class="hidden" onchange="handleLectureSlideFile(event)">
              <input type="file" id="lecture-doc-input" accept=".pdf" class="hidden" onchange="handleLectureDocAttach(event)">
              <input type="file" id="lecture-media-input" accept="image/*,video/*" class="hidden" onchange="handleLectureMediaAttach(event)">
              ${isDesktopLecture ? (() => {
                // Desktop: the same breadcrumb page header as every other Workspace page (class name | page), with the live timer on the right
                const backFn = (isWhiteboard && isTeacher) ? 'toggleLectureWhiteboard()' : 'minimizeLecture()';
                const clsName = escapeHtml(String((cls && cls.name) || 'Space'));
                const pageName = view === 'whiteboard' ? 'Whiteboard' : (view === 'slides' ? escapeHtml(String(lectureSlides ? lectureSlides.fileName : 'Present')) : 'Live session');
                return `<div class="ws-hdr ws-hdr-s ov-dcrumb-hdr lc-dhdr"><div class="ws-crumb"><button type="button" onclick="${backFn}">${clsName}</button><i>|</i><b>${pageName}</b></div><div class="cu-status" style="flex-shrink:0;white-space:nowrap;"><span id="lecture-call-timer">${formatCallTime(liveLectureState.seconds)}</span> \u00b7 Live</div></div>`;
              })() : `<div class="cu-top">
                <button onclick="${(isWhiteboard && isTeacher) ? 'toggleLectureWhiteboard()' : 'minimizeLecture()'}" title="Back" class="cu-glass">${IconBold('back','w-5 h-5')}</button>
                <div class="cu-title">
                  <div class="cu-title-name">${escapeHtml(headerLabel)}</div>
                  <div class="cu-status"><span id="lecture-call-timer">${formatCallTime(liveLectureState.seconds)}</span> · Live</div>
                </div>
                <button onclick="openLecturePeopleSheet()" title="People" aria-label="People" class="cu-glass">
                  ${Icon('users','w-5 h-5')}
                  <span class="cu-count">${peerCountTop}</span>
                </button>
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
                </div>`).join('') : `<div class="text-gray-400 text-sm text-center py-6">Files shared into this space will show up here.</div>`}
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
                <div class="text-sm font-bold text-gray-800">Space Pad</div>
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
        function openScheduleLectureOverlay(){
          scheduleLectureCourseId = null;
          openOverlay('scheduleLecture');
        }

        // Back arrow on Schedule Lecture returns to the class the teacher was in (same tab), not
        // the Classroom list
        function scheduleLectureBack(){
          if (scheduleLectureCourseId) { currentCourseId = scheduleLectureCourseId; scheduleLectureCourseId = null; openOverlay('courseDetail'); return; }
          openOverlay('classDetail');
        }

        function scheduleLectureHTML(){
          const cls = scheduleLectureCourseId ? courseVirtualClass(scheduleLectureCourseId) : myClasses.find(c => c.id === currentClassId);
          return `
            ${overlayHeader('Let\'s schedule', '20px', 'scheduleLectureBack()', null, { right: true, pb: '20px', titleSize: 'text-xl' })}
            <div class="px-5 pb-5 flex-1 overflow-y-auto no-scrollbar">
              <div class="text-sm text-gray-500 mb-5">Set up an upcoming session for ${cls ? cls.name : 'your space'}; ${scheduleLectureCourseId ? 'students enrolled in this course will see it on the course page and can join when it\'s live.' : 'members will see it in the Stream and can join when it\'s live.'}</div>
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
              <button onclick="submitScheduleLecture()" class="w-full font-semibold py-3 rounded-full text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">Schedule Session</button>
            </div>`;
        }

        function submitScheduleLecture(){
          const cls = scheduleLectureCourseId ? courseVirtualClass(scheduleLectureCourseId) : myClasses.find(c => c.id === currentClassId);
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
          if (cls.virtualCourseId) { currentCourseId = cls.virtualCourseId; scheduleLectureCourseId = null; openOverlay('courseDetail'); return; }
          classDetailTab = 'stream';
          openOverlay('classDetail');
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
          pushInAppNotification('Session scheduled', `${lecture.title} · ${dateLabel} at ${timeLabel}. Members have been notified.`);
        }

        // ---- Classroom notifications tab ----
        function openClassNotifItem(idx){
          const n = (window.__classNotifItems || [])[idx];
          if (!n || typeof showNotifDetail !== 'function') return;
          showNotifDetail({ icon: n.icon, iconBg: n.iconBg, iconClass: n.iconClass, title: n.title, time: '', body: n.body || '' });
        }
        function classNotificationsHTML(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          const items = [];
          (cls.lectures || []).forEach(l => {
            items.push({
              sortKey: l.status === 'live' ? '0' : ('1' + l.date + l.time),
              icon: 'video', iconBg: 'bg-blue-50', iconClass: 'text-[' + NAVY + ']',
              title: l.status === 'live' ? 'Live session' : 'Upcoming session',
              body: l.title + (l.status === 'live' ? ' is live now' : ' · ' + formatReminderDate(l.date) + ' at ' + formatTime12(l.time))
            });
          });
          (cls.classwork || []).forEach(w => {
            if (!w.dueRaw) return;
            items.push({
              sortKey: '2' + w.dueRaw,
              icon: 'doc', iconBg: 'bg-amber-50', iconClass: 'text-amber-600',
              title: classworkTypeLabel(w.type) + ' due',
              body: w.title + ' · due ' + formatReminderDate(w.dueRaw)
            });
          });
          (cls.announcements || []).forEach(a => {
            items.push({
              sortKey: '3' + (a.id || ''),
              icon: 'bell', iconBg: 'bg-emerald-50', iconClass: 'text-emerald-600',
              title: 'New announcement',
              body: a.text
            });
          });
          items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
          window.__classNotifItems = items;
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar px-5 pb-8">
<div style="padding-top:20px;" class="pb-3">
                <div class="flex items-center justify-start">
                  <button onclick="overlayGoBack()" class="flex items-center flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                  <h1 class="text-xl font-bold font-display grad-text truncate ml-3">Notifications</h1>
                </div>
              </div>
              <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3" style="margin-top:10px;">${escapeHtml(cls.name)}</div>
              ${items.length ? items.map((n, idx) => `
                <div class="py-3 flex items-start gap-3 cursor-pointer" style="${idx < items.length - 1 ? 'border-bottom:1px solid rgba(128,128,128,0.18);' : ''}" onclick="openClassNotifItem(${idx})">
                  <span class="w-10 h-10 rounded-full ${n.iconBg} ${n.iconClass} flex items-center justify-center flex-shrink-0">${NotifIcon(n.icon,'w-5 h-5')}</span>
                  <div class="min-w-0 flex-1">
                    <div class="font-semibold text-sm text-gray-800">${escapeHtml(n.title)}</div>
                    <div class="text-sm text-gray-500 truncate">${escapeHtml(n.body)}</div>
                  </div>
                </div>`).join('') : `
                <div class="flex flex-col items-center text-center py-16">
                  <div class="w-20 h-20 flex items-center justify-center mb-4 text-[${NAVY}]">${NotifIcon('bellOutline','w-9 h-9')}</div>
                  <div class="font-bold text-gray-700 mb-1">Nothing new yet</div>
                  <div class="text-sm text-gray-400 leading-relaxed">Announcements, sessions, and due dates from this space will show up here.</div>
                </div>`}
            </div>`;
        }

        // ---- Classwork tab (assignments/quizzes/polls list) ----
        function classworkTypeIcon(type){
          if (type === 'quiz') return 'edit';
          if (type === 'question') return 'questionBubble';
          if (type === 'material') return 'file';
          if (type === 'poll') return 'chart';
          return 'doc'; 
        }

        function myClassworkUserId(){
          return (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
        }

        function classworkSubmissionsMap(w){
          if (!w.submissions) w.submissions = {};
          return w.submissions;
        }
        function myClassworkSubmission(w){
          const uid = myClassworkUserId();
          return uid ? (classworkSubmissionsMap(w)[uid] || null) : null;
        }
        function classworkQuizSubmissionsMap(w){
          if (!w.quizSubmissions) w.quizSubmissions = {};
          return w.quizSubmissions;
        }
        function myClassworkQuizSubmission(w){
          const uid = myClassworkUserId();
          return uid ? (classworkQuizSubmissionsMap(w)[uid] || null) : null;
        }
        function classworkSubmitterName(cls, studentId){
          const s = (cls.students || []).find(s => s.id === studentId);
          return (s && s.name) || 'Member';
        }

        function classworkStatusBadge(w, isTeacher){
          if (w.type === 'quiz') {
            if (isTeacher) {
              const n = Object.keys(classworkQuizSubmissionsMap(w)).length;
              return `<span class="text-[10px] font-bold uppercase whitespace-nowrap ${n ? 'text-green-700' : 'text-gray-500'}">${n} submitted</span>`;
            }
            const mine = myClassworkQuizSubmission(w);
            return mine
              ? `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-green-700">Score: ${mine.autoScore}/${mine.total}</span>`
              : `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-gray-500">Not attempted</span>`;
          }
          if (w.type === 'material') return '';
          if (w.type === 'poll') {
            return w.myVote !== null
              ? `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-sky-700">Voted</span>`
              : `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-gray-500">Not voted</span>`;
          }
          if (isTeacher) {
            const n = Object.keys(classworkSubmissionsMap(w)).length;
            return `<span class="text-[10px] font-bold uppercase whitespace-nowrap ${n ? 'text-sky-700' : 'text-gray-500'}">${n} submitted</span>`;
          }
          const mine = myClassworkSubmission(w);
          if (mine && mine.graded) return `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-green-700">Graded: ${mine.score}${w.points ? '/' + w.points : ''}</span>`;
          if (mine) return `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-sky-700">Turned in</span>`;
          return `<span class="text-[10px] font-bold uppercase whitespace-nowrap text-gray-500">Not submitted</span>`;
        }

        // Tasks tab: assigned work first (it is what people act on), study materials after.
        function classworkMetaLine(w){
          const kind = classworkTypeLabel(w.type);
          let detail = '';
          if (w.type === 'quiz') { const n = (w.questions || []).length; detail = n + (n === 1 ? ' question' : ' questions'); }
          else if (w.type === 'poll') { const n = (w.options || []).length; detail = n + (n === 1 ? ' choice' : ' choices'); }
          else if (w.type !== 'material') detail = w.points ? w.points + (w.points === 1 ? ' point' : ' points') : 'Not graded';
          return [kind, detail, w.due ? 'Due ' + w.due : ''].filter(Boolean).join(' \u00b7 ');
        }

        // Status shown at the right of a task row: [text, tone] where tone is done, open or idle
        function classworkStatusChip(w, isTeacher){
          if (w.type === 'material') return null;
          if (w.type === 'quiz') {
            if (isTeacher) { const n = Object.keys(classworkQuizSubmissionsMap(w)).length; return n ? [n + ' taken', 'open'] : ['No attempts yet', 'idle']; }
            const mine = myClassworkQuizSubmission(w);
            return mine ? ['Scored ' + mine.autoScore + '/' + mine.total, 'done'] : ['Not taken yet', 'idle'];
          }
          if (w.type === 'poll') return w.myVote !== null ? ['You voted', 'open'] : ['Not voted yet', 'idle'];
          if (isTeacher) { const n = Object.keys(classworkSubmissionsMap(w)).length; return n ? [n + ' handed in', 'open'] : ['None handed in', 'idle']; }
          const mine = myClassworkSubmission(w);
          if (mine && mine.graded) return ['Graded ' + mine.score + (w.points ? '/' + w.points : ''), 'done'];
          if (mine) return ['Handed in', 'open'];
          return ['Not handed in', 'idle'];
        }

        function classworkTaskRow(w, isTeacher){
          const chip = classworkStatusChip(w, isTeacher);
          const note = w.instructions ? String(w.instructions).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
          return `
            <button onclick="openClassworkDetail('${w.id}')" class="tk-row">
              <span class="tk-ic">${Icon(classworkTypeIcon(w.type),'w-5 h-5')}</span>
              <span class="tk-main">
                <b>${escapeHtml(w.title)}</b>
                <small>${escapeHtml(classworkMetaLine(w))}</small>
                ${note ? `<span class="tk-note">${escapeHtml(note)}</span>` : ''}
              </span>
              ${chip ? `<span class="tk-chip ${chip[1]}">${escapeHtml(chip[0])}</span>` : ''}
            </button>`;
        }

        function classworkSectionHTML(title, count, rowsHTML, emptyTitle, emptySub){
          return `
            <section class="tk-sec">
              <div class="tk-h"><h3>${title}</h3>${count ? `<span>${count}</span>` : ''}</div>
              ${count ? rowsHTML : `<div class="tk-empty"><b>${emptyTitle}</b><span>${emptySub}</span></div>`}
            </section>`;
        }

        function classClassworkTabHTML(cls){
          const isTeacher = cls.role === 'teacher';
          const materials = cls.classwork.filter(w => w.type === 'material');
          const work = cls.classwork.filter(w => w.type !== 'material');
          // Same static plus button as the main Classroom page.
          const createFab = isTeacher ? `
            <button onclick="openClassworkCreateMenu()" title="Create" class="fixed flex items-center justify-center text-white rounded-2xl z-30" style="right:1.25rem;bottom:calc(1.25rem + env(safe-area-inset-bottom, 0px));width:2.5rem;height:2.5rem;background:rgba(30,144,255,0.85);box-shadow:0 8px 18px rgba(30,144,255,0.38),0 3px 8px rgba(0,0,0,0.22);">${IconBold('plus','w-5 h-5')}</button>` : '';
          if (isTeacher && !cls.classwork.length) {
            return `
              <div class="tk-first">
                <h3>What would you like to post?</h3>
                <p>Pick a type to get started. You can add more any time with the plus button.</p>
              </div>
              <div class="tk-opts">
                ${classworkCreateMenuOptionRow('doc','Assignment','The class hands in work and you grade it', "openNewAssignmentOverlay()")}
                ${classworkCreateMenuOptionRow('edit','Quiz','Questions that are marked for you', "openNewQuizOverlay()")}
                ${classworkCreateMenuOptionRow('questionBubble','Question','Ask the class something to answer', "openNewQuestionOverlay()")}
                ${classworkCreateMenuOptionRow('chart','Poll','Collect quick votes', "openNewPollOverlay()")}
                ${classworkCreateMenuOptionRow('file','Material','Share a file or reading, nothing to hand in', "openNewMaterialOverlay()", true)}
              </div>`;
          }
          return `
            ${classworkSectionHTML('Assigned work', work.length, work.map(w => classworkTaskRow(w, isTeacher)).join(''),
              'Nothing assigned yet',
              isTeacher ? 'Tap + to post an assignment, quiz, question or poll.' : 'When your moderator posts work, it will show up here.')}
            ${classworkSectionHTML('Study materials', materials.length, materials.map(w => classworkTaskRow(w, isTeacher)).join(''),
              'No study materials yet',
              isTeacher ? 'Slides, notes and readings you add will live here.' : "Your moderator hasn't shared any yet.")}
            ${isTeacher ? `<div style="height:60px;"></div>${createFab}` : ''}`;
        }

        function openClassworkCreateMenu(){
          openOverlay('classworkCreateMenu');
        }

        function classworkCreateMenuOptionRow(icon, label, sub, onclick, isLast){
          return `
            <button onclick="${onclick}" class="tk-opt">
              <span class="tk-ic">${Icon(icon,'w-5 h-5')}</span>
              <span class="tk-main"><b>${label}</b><small>${sub}</small></span>
              <span class="tk-go" aria-hidden="true">\u203a</span>
            </button>`;
        }

        // Desktop breadcrumb for the task pages: Workspace | Spaces | Space | Tasks | (New task |) page
        function classworkDeskCrumb(withMenu, last){
          const cls = myClasses.find(c => c.id === currentClassId);
          const nm = escapeHtml(String((cls && cls.name) || 'Space'));
          const back = "classDetailTab='classwork'; openOverlay('classDetail')";
          const pre = "if(typeof wsCloseNotices==='function'&&wsCloseNotices())return;";
          const out = [['Workspace', pre + "wsExitTo('home')"], ['Spaces', pre + "wsExitTo('spaces')"], [nm, back], ['Tasks', back]];
          if (withMenu) out.push(['New task', 'openClassworkCreateMenu()']);
          out.push([escapeHtml(last)]);
          return out;
        }

        function classworkCreateMenuHTML(){
          return `
            <span class="cw-page" aria-hidden="true" style="display:none;"></span>
            <div class="flex-1 overflow-y-auto px-5" style="display:flex;flex-direction:column;gap:0;">
<div class="-mx-5" style="margin-bottom:6px !important;">${overlayHeader('New task', 'var(--top-safe-pad)', "classDetailTab='classwork'; openOverlay('classDetail')", null, { pb: '12px', deskCrumb: classworkDeskCrumb(false, 'New task') })}</div>
              <div class="tk-first" style="margin-top:0;padding-top:8px;"><p>What would you like to post?</p></div>
              <div class="tk-opts">
                ${classworkCreateMenuOptionRow('doc','Assignment','The class hands in work and you grade it', "openNewAssignmentOverlay()")}
                ${classworkCreateMenuOptionRow('edit','Quiz','Questions that are marked for you', "openNewQuizOverlay()")}
                ${classworkCreateMenuOptionRow('questionBubble','Question','Ask the class something to answer', "openNewQuestionOverlay()")}
                ${classworkCreateMenuOptionRow('chart','Poll','Collect quick votes', "openNewPollOverlay()")}
                ${classworkCreateMenuOptionRow('file','Material','Share a file or reading, nothing to hand in', "openNewMaterialOverlay()", true)}
              </div>
            </div>`;
        }

        let announcementDraft = '';
        let announcementMenuOpen = false;

        let announcementDraftAttachments = [];

        // ---- New announcement form ----
        function resetAnnouncementDraftAttachments(){
          announcementDraftAttachments.forEach(a => { if (a.url) URL.revokeObjectURL(a.url); });
          announcementDraftAttachments = [];
        }

        function openNewAnnouncementOverlay(){
          announcementDraft = '';
          announcementMenuOpen = false;
          resetAnnouncementDraftAttachments();
          openOverlay('newAnnouncement');
        }

        function toggleAnnouncementMenu(){
          announcementMenuOpen = !announcementMenuOpen;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = newAnnouncementHTML();
          attachMenuScrollCloser(ov ? ov.querySelector('.overflow-y-auto') : null, announcementMenuOpen, 'toggleAnnouncementMenu');
        }

        function discardAnnouncementDraft(){
          announcementDraft = '';
          announcementMenuOpen = false;
          resetAnnouncementDraftAttachments();
          classDetailTab = 'stream';
          openOverlay('classDetail');
        }

        function isImageAttachmentFile(f){
          if (f && f.type && f.type.indexOf('image/') === 0) return true;
          return /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i.test((f && f.name) || '');
        }

        function handleAnnouncementAttachFile(event){
          const files = Array.from(event.target.files || []);
          files.forEach(file => {
            const id = 'aa' + Date.now() + Math.random().toString(36).slice(2);
            const url = URL.createObjectURL(file);
            const entry = { id, name: file.name, file, url, type: file.type, uploading: true };
            announcementDraftAttachments.push(entry);
            entry.uploadPromise = uploadClassworkFileToStorage(file, id).then(remoteUrl => {
              if (!announcementDraftAttachments.includes(entry)) return; 
              if (remoteUrl) entry.url = remoteUrl; 
              entry.uploading = false;
              const strip = document.getElementById('announcement-attach-strip');
              if (strip) strip.innerHTML = announcementAttachStripHTML();
            });
          });
          event.target.value = '';
          const strip = document.getElementById('announcement-attach-strip');
          if (strip) strip.innerHTML = announcementAttachStripHTML();
        }

        function removeAnnouncementAttachment(id){
          const a = announcementDraftAttachments.find(x => x.id === id);
          if (a && a.url) URL.revokeObjectURL(a.url);
          announcementDraftAttachments = announcementDraftAttachments.filter(x => x.id !== id);
          const strip = document.getElementById('announcement-attach-strip');
          if (strip) strip.innerHTML = announcementAttachStripHTML();
        }

        function announcementAttachStripHTML(){
          if (!announcementDraftAttachments.length) return '';
          return `
            <div class="pill-bleed flex items-center gap-2 overflow-x-auto pb-1">
              ${announcementDraftAttachments.map(a => `
                <span class="flex items-center gap-1.5 bg-gray-100 rounded-full pl-1 pr-2 py-1 flex-shrink-0">
                  <span class="w-6 h-6 rounded-full bg-white flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${isImageAttachmentFile(a) ? `<img alt="Post image" src="${a.url}" class="w-full h-full object-cover">` : Icon('doc','w-3.5 h-3.5')}</span>
                  <span class="text-xs font-semibold text-gray-700 truncate" style="max-width:140px;">${escapeHtml(a.name)}${a.uploading ? ' · Uploading…' : ''}</span>
                  <button onclick="removeAnnouncementAttachment('${a.id}')" class="text-gray-400 flex-shrink-0">${Icon('close','w-3 h-3')}</button>
                </span>`).join('')}
            </div>`;
        }

        // Desktop breadcrumb for the Stream composer: Workspace | Spaces | Space | Announcements | Stream
        function announcementDeskCrumb(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const nm = escapeHtml(String((cls && cls.name) || 'Space'));
          const pre = "if(typeof wsCloseNotices==='function'&&wsCloseNotices())return;";
          return [['Workspace', pre + "wsExitTo('home')"], ['Spaces', pre + "wsExitTo('spaces')"], [nm, 'discardAnnouncementDraft()'], ['Announcements', 'discardAnnouncementDraft()'], ['Stream']];
        }

        function newAnnouncementHTML(){
          // Phones keep their original Stream page; the breadcrumb layout below is desktop only
          if (window.innerWidth < 1100) return newAnnouncementHTMLPhone();
          const cls = myClasses.find(c => c.id === currentClassId);
          const canPost = announcementDraft.trim().length > 0;
          return `
            <span class="cw-page" aria-hidden="true" style="display:none;"></span>
            <div class="flex-1 overflow-y-auto px-5 ann-page">
<div class="-mx-5" style="margin-bottom:6px !important;">${overlayHeader('Stream', 'var(--top-safe-pad)', 'discardAnnouncementDraft()', null, { pb: '12px', deskCrumb: announcementDeskCrumb() })}</div>
              <div class="nf">
                ${cls && cls.name ? `<div class="tk-first" style="padding:0;"><p>${escapeHtml(cls.name)}</p></div>` : ''}
                <textarea id="announcement-text-input" class="nf-in" oninput="announcementDraft=this.value; const b=document.getElementById('announcement-create-btn'); if(b){const c=announcementDraft.trim().length>0; b.disabled=!c; b.classList.toggle('ready',c);}" placeholder="Announce something to your space" rows="6">${announcementDraft}</textarea>
                <input type="file" id="announcement-attach-input" multiple class="hidden" onchange="handleAnnouncementAttachFile(event)">
                <button onclick="document.getElementById('announcement-attach-input').click()" class="nf-attach">
                  ${Icon('paperclip','w-5 h-5')}
                  <span><b>Add attachment</b><small>A picture or file to go with it (optional)</small></span>
                </button>
                <div id="announcement-attach-strip">${announcementAttachStripHTML()}</div>
              </div>
            </div>
            <div class="nf-foot">
              <button onclick="submitNewAnnouncement()" ${canPost ? '' : 'disabled'} data-why="Write something first, then you can post it." id="announcement-create-btn" class="nf-create${canPost ? ' ready' : ''}">Create</button>
            </div>`;
        }

        function newAnnouncementHTMLPhone(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const canPost = announcementDraft.trim().length > 0;
          return `
            <div class="flex-1 overflow-y-auto px-5 ann-page" style="padding-top:var(--top-safe-pad);">
              <div class="ws-hdr ws-hdr-s ws-st-hdr ann-hdr" style="position:relative;">
                <button type="button" class="ws-circ ws-back" onclick="discardAnnouncementDraft()" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4" stroke="#1e90ff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                <div class="ws-st-ht"><b>Stream</b><small>${cls ? escapeHtml(cls.name || '') : ''}</small></div>
              </div>
              <textarea id="announcement-text-input" oninput="announcementDraft=this.value; const b=document.getElementById('announcement-create-btn'); if(b){const c=announcementDraft.trim().length>0; b.disabled=!c; b.className='w-full font-semibold py-3 rounded-full '+(c?'text-white':'text-gray-400 bg-gray-100'); b.style.background=c?'linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)':''; b.style.boxShadow=c?'0 4px 14px rgba(65,105,225,0.35)':'';}" placeholder="Announce something to your space" rows="6" class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-6">${announcementDraft}</textarea>
              <input type="file" id="announcement-attach-input" multiple class="hidden" onchange="handleAnnouncementAttachFile(event)">
              <button onclick="document.getElementById('announcement-attach-input').click()" class="flex items-center gap-2 text-sm font-semibold" style="color:${NAVY};">${Icon('paperclip','w-4 h-4')} Add attachment</button>
              <div id="announcement-attach-strip" class="mt-3">${announcementAttachStripHTML()}</div>
            </div>
            <div class="flex-shrink-0 w-full" style="padding:0 1.25rem calc(env(safe-area-inset-bottom, 0px) + 16px);">
              <button onclick="submitNewAnnouncement()" ${canPost ? '' : 'disabled'} data-why="Write something first, then you can post it." id="announcement-create-btn" class="w-full font-semibold py-3 rounded-full ${canPost ? 'text-white' : 'text-gray-400 bg-gray-100'}" style="${canPost ? `background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);` : ''}">Create</button>
            </div>`;
        }

        function announcementPostingOverlayHTML(){
          return `
            <div class="w-full h-full flex flex-col items-center justify-center" style="background:linear-gradient(160deg, #ffffff 0%, #f4f7fc 50%, #ffffff 100%);">
              <div style="width:46px;height:46px;border-radius:50%;border:3px solid rgba(10,37,64,0.14);border-top-color:${NAVY};animation:classroom-spin .7s linear infinite;"></div>
              <div class="mt-4 text-sm font-semibold" style="color:${NAVY};">Posting announcement...</div>
            </div>`;
        }

        function finalizeNewAnnouncementSubmit(cls, text){
          const attachments = announcementDraftAttachments.map(a => ({ id: a.id, name: a.name, url: a.url, type: a.type || (a.file ? a.file.type : '') }));
          cls.announcements.unshift({ id: 'a-' + Date.now(), text, createdAt: Date.now(), comments: [], attachments });
          queueSaveClassRemote(cls);
          announcementDraftAttachments = [];
          classDetailTab = 'stream';
          openOverlay('classDetail');
        }

        function submitNewAnnouncement(){
          if (!requireCompleteProfile()) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          const text = (document.getElementById('announcement-text-input') ? document.getElementById('announcement-text-input').value : announcementDraft).trim();
          if (!cls || !text) return;
          const pendingUploads = announcementDraftAttachments.filter(a => a.uploading && a.uploadPromise).map(a => a.uploadPromise);
          if (pendingUploads.length) {
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = announcementPostingOverlayHTML();
            Promise.all(pendingUploads.map(p => p.catch(() => null))).then(() => finalizeNewAnnouncementSubmit(cls, text));
            return;
          }
          finalizeNewAnnouncementSubmit(cls, text);
        }

        let classworkDraftType = 'assignment';
        let classworkDraftAttachments = [];

        // ---- New assignment/question/material form ----
        function resetClassworkDraftAttachments(){
          classworkDraftAttachments.forEach(a => { if (a.url) URL.revokeObjectURL(a.url); });
          classworkDraftAttachments = [];
        }

        function openNewAssignmentOverlay(){ classworkDraftType = 'assignment'; resetClassworkDraftAttachments(); openOverlay('newClasswork'); }
        function openNewQuestionOverlay(){ classworkDraftType = 'question'; resetClassworkDraftAttachments(); openOverlay('newClasswork'); }
        function openNewMaterialOverlay(){ classworkDraftType = 'material'; resetClassworkDraftAttachments(); openOverlay('newClasswork'); }

        function openNewClassworkOverlay(){ openNewAssignmentOverlay(); }

        function classworkTypeLabel(type){
          if (type === 'quiz') return 'Quiz';
          if (type === 'question') return 'Question';
          if (type === 'material') return 'Material';
          if (type === 'poll') return 'Poll';
          return 'Assignment';
        }

        // Shared bits of the task forms: filled fields, Colmeak labels, Inter text, sentence case throughout
        function nfReady(el, btnId){
          const b = document.getElementById(btnId); if (!b) return;
          const ok = el.value.trim().length > 0;
          b.disabled = !ok; b.classList.toggle('ready', ok);
        }
        function nfDueInput(id){
          return `<input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="10" placeholder="DD/MM/YYYY" oninput="this.value=formatTypedDateDigits(this.value)" id="${id}" class="nf-in">`;
        }

        function newClassworkHTML(){
          const type = classworkDraftType;
          const copy = {
            assignment: { head: 'New assignment', title: 'Assignment title', note: 'What should members do? (optional)', cta: 'Post assignment', files: 'Worksheets or reference files (optional)' },
            question:   { head: 'New question',   title: 'Your question',    note: 'Add context or hints (optional)',    cta: 'Post question',   files: 'A picture or file to go with it (optional)' },
            material:   { head: 'New material',   title: 'Material title',   note: 'What is this for? (optional)',        cta: 'Share material',  files: 'Slides, notes, readings or images' },
          }[type] || { head: 'New task', title: 'Title', note: 'Instructions (optional)', cta: 'Post', files: '' };
          const scored = type !== 'material';
          return `
            <span class="cw-page" aria-hidden="true" style="display:none;"></span>
            <div class="flex-1 overflow-y-auto px-5">
<div class="-mx-5" style="margin-bottom:6px !important;">${overlayHeader(copy.head, 'var(--top-safe-pad)', 'openClassworkCreateMenu()', null, { pb: '12px', deskCrumb: classworkDeskCrumb(true, copy.head) })}</div>
              <div class="nf">
                <input type="text" id="classwork-title-input" class="nf-in nf-title" placeholder="${copy.title}" autocomplete="off" oninput="nfReady(this,'classwork-create-btn')">
                <textarea id="classwork-instructions-input" class="nf-in" rows="4" placeholder="${copy.note}"></textarea>
                ${scored ? `
                <div class="nf-row">
                  <div class="nf-f">
                    <label class="nf-l">Points</label>
                    <input type="number" inputmode="numeric" id="classwork-points-input" placeholder="100" class="nf-in">
                    <span class="nf-h">Leave empty for no grade</span>
                  </div>
                  <div class="nf-f">
                    <label class="nf-l">Due date</label>
                    ${nfDueInput('classwork-due-input')}
                    ${typedDateHintHTML()}
                  </div>
                </div>` : ''}
                <input type="file" id="classwork-attach-input" multiple class="hidden" onchange="handleClassworkAttachFile(event)">
                <button onclick="document.getElementById('classwork-attach-input').click()" class="nf-attach">
                  ${Icon('paperclip','w-5 h-5')}
                  <span><b>Add files</b><small>${copy.files}</small></span>
                </button>
                <div id="classwork-attach-strip">${classworkAttachStripHTML()}</div>
              </div>
            </div>
            <div class="nf-foot">
              <button onclick="submitNewClasswork()" id="classwork-create-btn" class="nf-create" data-why="Fill in the first field to continue." disabled>${copy.cta}</button>
            </div>`;
        }

        function handleClassworkAttachFile(event){
          const files = Array.from(event.target.files || []);
          files.forEach(file => {
            const id = 'ca' + Date.now() + Math.random().toString(36).slice(2);
            const url = URL.createObjectURL(file);
            const entry = { id, name: file.name, file, url, uploading: true };
            classworkDraftAttachments.push(entry);
            uploadClassworkFileToStorage(file, id).then(remoteUrl => {
              if (!classworkDraftAttachments.includes(entry)) return; 
              if (remoteUrl) entry.url = remoteUrl; 
              entry.uploading = false;
              const strip = document.getElementById('classwork-attach-strip');
              if (strip) strip.innerHTML = classworkAttachStripHTML();
            });
          });
          event.target.value = '';
          const strip = document.getElementById('classwork-attach-strip');
          if (strip) strip.innerHTML = classworkAttachStripHTML();
        }

        function removeClassworkAttachment(id){
          const a = classworkDraftAttachments.find(x => x.id === id);
          if (a && a.url) URL.revokeObjectURL(a.url);
          classworkDraftAttachments = classworkDraftAttachments.filter(x => x.id !== id);
          const strip = document.getElementById('classwork-attach-strip');
          if (strip) strip.innerHTML = classworkAttachStripHTML();
        }

        function classworkAttachStripHTML(){
          if (!classworkDraftAttachments.length) return '';
          return `
            <div class="flex items-center gap-2 overflow-x-auto pb-1">
              ${classworkDraftAttachments.map(a => `
                <span class="flex items-center gap-1.5 bg-gray-100 rounded-full pl-1 pr-2 py-1 flex-shrink-0">
                  <span class="w-6 h-6 rounded-full bg-white flex items-center justify-center text-gray-600 flex-shrink-0">${Icon('doc','w-3.5 h-3.5')}</span>
                  <span class="text-xs font-semibold text-gray-700 truncate" style="max-width:140px;">${escapeHtml(a.name)}${a.uploading ? ' · Uploading…' : ''}</span>
                  <button onclick="removeClassworkAttachment('${a.id}')" class="text-gray-400 flex-shrink-0">${Icon('close','w-3 h-3')}</button>
                </span>`).join('')}
            </div>`;
        }

        function submitNewClasswork(){
          if (!requireCompleteProfile()) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          const title = (document.getElementById('classwork-title-input') || {}).value.trim();
          if (!cls || !title) return;
          if (classworkDraftAttachments.some(a => a.uploading)) { openAppAlertModal('Still uploading -- give it a moment and try again.'); return; }
          const instructions = (document.getElementById('classwork-instructions-input') || {}).value.trim();
          const pointsInput = document.getElementById('classwork-points-input');
          const points = pointsInput ? pointsInput.value.trim() : '';
          const dueTyped = (document.getElementById('classwork-due-input') || {}).value || '';
          const dueParsed = parseTypedDateDDMMYYYY(dueTyped);
          if (dueTyped.trim() && (dueParsed.error || !dueParsed.iso)) { openAppAlertModal(dueParsed.error || 'Please enter the due date as DD/MM/YYYY.'); return; }
          const due = dueParsed.iso;
          cls.classwork.unshift({
            id: 'w-' + Date.now(), type: classworkDraftType, title, instructions, points,
            due: due ? formatDueDate(due) : '', dueRaw: due || '',
            submissions: {},
            attachments: classworkDraftAttachments.map(a => ({ id: a.id, name: a.name, url: a.url }))
          });
          queueSaveClassRemote(cls);
          classworkDraftAttachments = []; 
          if (due) ensureNotificationPermission();
          classDetailTab = 'classwork';
          openOverlay('classDetail');
        }

        function formatDueDate(iso){
          const d = new Date(iso + 'T00:00:00');
          return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }

        let quizQuestionCounter = 0;

        // ---- New quiz (classwork) builder ----
        function openNewQuizOverlay(){
          quizQuestionCounter = 0;
          openOverlay('newQuiz');
        }

        function quizQuestionBlockHTML(n){
          return `
            <div class="quiz-question-block nf-card" data-qindex="${n}">
              <div class="nf-card-h">
                <b>Question ${n + 1}</b>
                <button onclick="removeQuizQuestionBlock(this)" class="nf-x" aria-label="Remove question">${Icon('close','w-4 h-4')}</button>
              </div>
              <input type="text" class="quiz-q-text nf-in nf-title" placeholder="Type the question" autocomplete="off">
              <div class="nf-h" style="margin:2px 0 0;">Fill in four answers, then tap the circle beside the right one.</div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${[0,1,2,3].map(i => `
                  <label class="nf-opt">
                    <input type="radio" name="quiz-correct-${n}" value="${i}" class="quiz-q-correct" ${i === 0 ? 'checked' : ''}>
                    <input type="text" class="quiz-q-option nf-in" placeholder="Answer ${i + 1}" autocomplete="off">
                  </label>`).join('')}
              </div>
            </div>`;
        }

        function addQuizQuestionBlock(){
          quizQuestionCounter++;
          const container = document.getElementById('quiz-questions-container');
          if (container) container.insertAdjacentHTML('beforeend', quizQuestionBlockHTML(quizQuestionCounter));
        }

        function removeQuizQuestionBlock(btn){
          const block = btn.closest('.quiz-question-block');
          const container = document.getElementById('quiz-questions-container');
          if (block && container && container.children.length > 1) block.remove();
        }

        function newQuizHTML(){
          return `
            <span class="cw-page" aria-hidden="true" style="display:none;"></span>
            <div class="flex-1 overflow-y-auto px-5">
<div class="-mx-5" style="margin-bottom:6px !important;">${overlayHeader('New quiz', 'var(--top-safe-pad)', 'openClassworkCreateMenu()', null, { pb: '12px', deskCrumb: classworkDeskCrumb(true, 'New quiz') })}</div>
              <div class="nf">
                <input type="text" id="quiz-title-input" class="nf-in nf-title" placeholder="Quiz title" autocomplete="off">
                <textarea id="quiz-instructions-input" class="nf-in" rows="3" placeholder="Anything members should know first? (optional)"></textarea>
                <div class="nf-row">
                  <div class="nf-f">
                    <label class="nf-l">Points</label>
                    <input type="number" inputmode="numeric" id="quiz-points-input" placeholder="e.g. 100" class="nf-in">
                    <span class="nf-h">Leave empty for no grade</span>
                  </div>
                  <div class="nf-f">
                    <label class="nf-l">Due date</label>
                    ${nfDueInput('quiz-due-input')}
                    ${typedDateHintHTML()}
                  </div>
                </div>
                <div class="nf-sec"><h3>Questions</h3></div>
                <div id="quiz-questions-container">${quizQuestionBlockHTML(0)}</div>
                <button onclick="addQuizQuestionBlock()" class="nf-add">${Icon('plus','w-4 h-4')} Add another question</button>
              </div>
            </div>
            <div class="nf-foot">
              <button onclick="submitNewQuiz()" class="nf-create ready">Post quiz</button>
            </div>`;
        }

        function submitNewQuiz(){
          if (!requireCompleteProfile()) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          const title = (document.getElementById('quiz-title-input') || {}).value.trim();
          if (!cls || !title) { openAppAlertModal('Give the quiz a title first.'); return; }
          const instructions = (document.getElementById('quiz-instructions-input') || {}).value.trim();
          const points = (document.getElementById('quiz-points-input') || {}).value.trim();
          const dueTyped = (document.getElementById('quiz-due-input') || {}).value || '';
          const dueParsed = parseTypedDateDDMMYYYY(dueTyped);
          if (dueTyped.trim() && (dueParsed.error || !dueParsed.iso)) { openAppAlertModal(dueParsed.error || 'Please enter the due date as DD/MM/YYYY.'); return; }
          const due = dueParsed.iso;
          const blocks = Array.from(document.querySelectorAll('#quiz-questions-container .quiz-question-block'));
          const questions = [];
          for (const block of blocks) {
            const text = block.querySelector('.quiz-q-text').value.trim();
            const options = Array.from(block.querySelectorAll('.quiz-q-option')).map(i => i.value.trim());
            const correctRadio = block.querySelector('.quiz-q-correct:checked');
            const correct = correctRadio ? parseInt(correctRadio.value, 10) : 0;
            if (text && options.every(o => o)) questions.push({ text, options, correct });
          }
          if (!questions.length) { openAppAlertModal('Add at least one complete question: the question and all four answers.'); return; }
          cls.classwork.unshift({
            id: 'w-' + Date.now(), type: 'quiz', title, instructions, points,
            due: due ? formatDueDate(due) : '', dueRaw: due || '',
            questions, quizSubmissions: {}
          });
          queueSaveClassRemote(cls);
          if (due) ensureNotificationPermission();
          classDetailTab = 'classwork';
          openOverlay('classDetail');
        }

        let pollOptionCounter = 0;

        // ---- New poll builder ----
        function openNewPollOverlay(){
          pollOptionCounter = 0;
          openOverlay('newPoll');
        }

        function pollOptionRowHTML(n){
          return `
            <div class="poll-option-row nf-opt">
              <input type="text" class="poll-option-input nf-in" placeholder="Choice ${n + 1}" autocomplete="off">
              <button onclick="removePollOptionRow(this)" class="nf-x" aria-label="Remove choice">${Icon('close','w-4 h-4')}</button>
            </div>`;
        }

        function addPollOptionRow(){
          pollOptionCounter++;
          const container = document.getElementById('poll-options-container');
          if (container) container.insertAdjacentHTML('beforeend', pollOptionRowHTML(pollOptionCounter));
        }

        function removePollOptionRow(btn){
          const row = btn.closest('.poll-option-row');
          const container = document.getElementById('poll-options-container');
          if (row && container && container.children.length > 2) row.remove();
        }

        function newPollHTML(){
          return `
            <span class="cw-page" aria-hidden="true" style="display:none;"></span>
            <div class="flex-1 overflow-y-auto px-5">
<div class="-mx-5" style="margin-bottom:6px !important;">${overlayHeader('New poll', 'var(--top-safe-pad)', 'openClassworkCreateMenu()', null, { pb: '12px', deskCrumb: classworkDeskCrumb(true, 'New poll') })}</div>
              <div class="nf">
                <input type="text" id="poll-title-input" class="nf-in nf-title" placeholder="What do you want to ask?" autocomplete="off">
                <div class="nf-sec"><h3>Choices</h3><span class="nf-h" style="margin:0;">Add at least two</span></div>
                <div id="poll-options-container" style="display:flex;flex-direction:column;gap:10px;">${pollOptionRowHTML(0)}${pollOptionRowHTML(1)}</div>
                <button onclick="addPollOptionRow()" class="nf-add">${Icon('plus','w-4 h-4')} Add a choice</button>
              </div>
            </div>
            <div class="nf-foot">
              <button onclick="submitNewPoll()" class="nf-create ready">Post poll</button>
            </div>`;
        }

        function submitNewPoll(){
          if (!requireCompleteProfile()) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          const title = (document.getElementById('poll-title-input') || {}).value.trim();
          if (!cls || !title) { openAppAlertModal('Ask the class something first.'); return; }
          const optionTexts = Array.from(document.querySelectorAll('#poll-options-container .poll-option-input'))
            .map(i => i.value.trim()).filter(Boolean);
          if (optionTexts.length < 2) { openAppAlertModal('Add at least 2 choices.'); return; }
          cls.classwork.unshift({
            id: 'w-' + Date.now(), type: 'poll', title, instructions: '',
            options: optionTexts.map(text => ({ text, votes: 0 })),
            myVote: null
          });
          queueSaveClassRemote(cls);
          classDetailTab = 'classwork';
          openOverlay('classDetail');
        }

        let currentClassworkId = null;

        // ---- Classwork detail (view/submit/grade) ----
        function openClassworkDetail(id){
          currentClassworkId = id;
          classworkDetailMenuOpen = false;
          openOverlay('classworkDetail');
        }

        function currentClasswork(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return null;
          return cls.classwork.find(w => w.id === currentClassworkId) || null;
        }

        let classworkDetailMenuOpen = false;

        function toggleClassworkDetailMenu(){
          classworkDetailMenuOpen = !classworkDetailMenuOpen;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classworkDetailHTML();
          attachMenuScrollCloser(ov ? ov.querySelector('.overflow-y-auto') : null, classworkDetailMenuOpen, 'toggleClassworkDetailMenu');
        }

        function deleteCurrentClasswork(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const w = currentClasswork();
          if (!cls || !w) return;
          cls.classwork = cls.classwork.filter(x => x.id !== w.id);
          classworkDetailMenuOpen = false;
          classDetailTab = 'classwork';
          openOverlay('classDetail');
        }

        function classworkDetailHTML(){
          const w = currentClasswork();
          if (!w) { setTimeout(() => { classDetailTab = 'classwork'; openOverlay('classDetail'); }, 0); return '<div class="flex-1"></div>'; }
          const cls = myClasses.find(c => c.id === currentClassId);
          const isTeacher = cls && cls.role === 'teacher';
          return `
            <span class="cw-page" aria-hidden="true" style="display:none;"></span>
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto px-5 pb-8">
<div class="-mx-5">
              ${(() => {
                // Desktop: the same breadcrumb header as the other Workspace pages (Workspace | Spaces | Space | Tasks | Type)
                const nm = escapeHtml(String((cls && cls.name) || 'Space'));
                const back = "classDetailTab='classwork'; openOverlay('classDetail')";
                const crumbBtn = (t, fn) => `<button type="button" onclick="${fn}">${t}</button>`;
                const menu = isTeacher ? `<button type="button" onclick="toggleClassworkDetailMenu()" class="ws-circ ws-more" aria-label="More options" style="margin-left:auto;">${Icon('menuBars','w-5 h-5')}</button>${classworkDetailMenuOpen ? classMenuSheetHTML('toggleClassworkDetailMenu', [{ onclick: 'deleteCurrentClasswork()', icon: 'trash', label: 'Delete', cls: 'text-red-500' }]) : ''}` : '';
                return `<div class="cw-dhdr ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb">${crumbBtn('Workspace', "if(typeof wsCloseNotices==='function'&&wsCloseNotices())return;wsExitTo('home')")}<i>|</i>${crumbBtn('Spaces', "if(typeof wsCloseNotices==='function'&&wsCloseNotices())return;wsExitTo('spaces')")}<i>|</i>${crumbBtn(nm, back)}<i>|</i>${crumbBtn('Tasks', back)}<i>|</i><b>${classworkTypeLabel(w.type)}</b></div>${menu}</div>`;
              })()}
              <div class="cw-mhdr">
              ${isTeacher ? `<div class="w-full px-5 relative" style="padding-top:var(--top-safe-pad);padding-bottom:20px;">
                <div class="flex items-center justify-between">
                  <button onclick="classDetailTab='classwork'; openOverlay('classDetail')" class="w-8 h-8 flex items-center justify-center flex-shrink-0">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                  <h1 class="text-base font-bold font-display grad-text absolute left-1/2 -translate-x-1/2 truncate" style="max-width:60%;">${classworkTypeLabel(w.type)}</h1>
                  <button onclick="toggleClassworkDetailMenu()" class="w-8 h-8 flex items-center justify-center flex-shrink-0">${gradIcon(Icon('menuBars','w-6 h-6'))}</button>
                  ${classworkDetailMenuOpen ? classMenuSheetHTML('toggleClassworkDetailMenu', [{ onclick: 'deleteCurrentClasswork()', icon: 'trash', label: 'Delete', cls: 'text-red-500' }]) : ''}
                </div>
              </div>` : overlayHeader(classworkTypeLabel(w.type), 'var(--top-safe-pad)', "classDetailTab='classwork'; openOverlay('classDetail')", null, { center: true, pb: '20px' })}
              </div>
</div>
                <div class="text-xl font-bold text-gray-800 mb-1">${escapeHtml(w.title)}</div>
                <div class="text-xs text-gray-400 mb-4 flex items-center gap-2 flex-wrap">
                  ${w.type === 'quiz' ? w.questions.length + ' questions' : w.type === 'poll' ? w.options.length + ' options' : (w.points ? w.points + ' points' : 'Unscored')}
                  ${w.due ? ' · Due ' + w.due : ''}
                </div>
                ${w.instructions ? `<div class="mb-5 text-sm text-gray-700 leading-relaxed">${w.instructions}</div>` : ''}
                ${(w.attachments && w.attachments.length) ? `
                <div class="pill-bleed flex items-center gap-2 overflow-x-auto pb-1 mb-5">
                  ${w.attachments.map(a => `
                    <button onclick="openClassworkFile('${escapeHtml(a.url)}')" title="Open ${escapeHtml(a.name)}" class="flex items-center gap-1.5 bg-white rounded-full pl-1 pr-3 py-1 flex-shrink-0 shadow-sm">
                      <span class="w-6 h-6 flex items-center justify-center text-[${NAVY}] flex-shrink-0">${Icon('doc','w-3.5 h-3.5')}</span>
                      <span class="text-xs font-semibold text-gray-700 truncate" style="max-width:140px;">${escapeHtml(a.name)}</span>
                    </button>`).join('')}
                </div>` : ''}
                ${w.type === 'quiz' ? classworkQuizDetailHTML(w) : w.type === 'poll' ? classworkPollDetailHTML(w) : classworkAssignmentDetailHTML(w)}
              </div>
            </div>`;
        }

        // ---- Assignment submission + grading ----
        function classworkAssignmentDetailHTML(w){
          const cls = myClasses.find(c => c.id === currentClassId);
          const isTeacher = cls && cls.role === 'teacher';

          if (isTeacher) {
            const subs = classworkSubmissionsMap(w);
            const studentIds = Object.keys(subs);
            if (!studentIds.length) {
              return `
                <div class="flex flex-col items-center text-center py-10">
                  <div class="w-20 h-20 flex items-center justify-center mb-4 text-[${NAVY}]">${Icon('doc','w-9 h-9')}</div>
                  <div class="font-bold text-gray-700 mb-1">No submissions yet</div>
                  <div class="text-sm text-gray-400 leading-relaxed">You'll be able to grade each member's work here once they turn it in.</div>
                </div>`;
            }
            return studentIds.map(sid => {
              const sub = subs[sid];
              const name = classworkSubmitterName(cls, sid);
              return `
              <div class="py-2 mb-3">
                <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">${escapeHtml(name)} · ${sub.submittedAt}</div>
                <div class="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap mb-3">${escapeHtml(sub.text)}</div>
                <div class="flex items-center gap-3 mb-3">
                  <input type="number" id="classwork-score-input-${sid}" value="${sub.score !== null && sub.score !== undefined ? sub.score : ''}" placeholder="Score" class="w-24 bg-gray-100 border border-gray-200 rounded-2xl px-3 py-2 text-sm">
                  <div class="text-sm text-gray-400">${w.points ? 'out of ' + w.points : 'points'}</div>
                </div>
                <textarea id="classwork-remark-input-${sid}" placeholder="Remark / feedback (optional)" rows="2" class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-3">${sub.remark || ''}</textarea>
                <button onclick="saveClassworkGrade('${w.id}','${sid}')" class="w-full font-semibold py-2.5 rounded-2xl" style="color:${NAVY};background:rgba(30,144,255,0.12);">${sub.graded ? 'Update grade' : 'Save grade'}</button>
                ${sub.graded ? `<div class="text-center text-xs text-green-600 font-semibold mt-2">Graded: ${sub.score}${w.points ? '/' + w.points : ''}</div>` : ''}
              </div>`;
            }).join('');
          }

          const mine = myClassworkSubmission(w);
          const submissionSection = mine ? `
            <div class="py-2 mb-4">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Your submission · ${mine.submittedAt}</div>
              <div class="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">${escapeHtml(mine.text)}</div>
            </div>
            ${mine.graded ? '' : `<button onclick="unsubmitClasswork('${w.id}')" class="text-xs font-semibold text-gray-400 mb-5">Unsubmit &amp; edit</button>`}
          ` : `
            <div class="py-2 mb-5">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Your work</div>
              <textarea id="classwork-submission-input" placeholder="Type your answer here..." rows="5" class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-3"></textarea>
              <button onclick="submitClassworkAssignment('${w.id}')" class="w-full text-white font-semibold py-2.5 rounded-2xl" style="background:rgba(30,144,255,0.55);">Turn in</button>
            </div>
          `;
          const gradeSummary = (mine && mine.graded) ? `
            <div class="py-2">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1">Grade</div>
              <div class="text-lg font-bold text-[${NAVY}]">${mine.score}${w.points ? '/' + w.points : ''}</div>
              ${mine.remark ? `<div class="text-sm text-gray-600 mt-2 leading-relaxed">${mine.remark}</div>` : ''}
            </div>` : '';
          return submissionSection + gradeSummary;
        }

        function submitClassworkAssignment(id){
          const w = currentClasswork();
          if (!w || w.id !== id) return;
          const uid = myClassworkUserId();
          if (!uid) return;
          const input = document.getElementById('classwork-submission-input');
          const text = input ? input.value.trim() : '';
          if (!text) { openAppAlertModal('Write something before turning it in.'); return; }
          const now = new Date();
          const submittedAt = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          classworkSubmissionsMap(w)[uid] = { text, submittedAt, score: null, remark: '', graded: false };
          document.getElementById('overlay').innerHTML = classworkDetailHTML();
          classSubmissionRpc('submit_classwork_assignment', { p_class_id: currentClassId, p_work_id: w.id, p_text: text, p_submitted_at: submittedAt });
        }

        function unsubmitClasswork(id){
          const w = currentClasswork();
          if (!w || w.id !== id) return;
          const uid = myClassworkUserId();
          if (!uid) return;
          delete classworkSubmissionsMap(w)[uid];
          document.getElementById('overlay').innerHTML = classworkDetailHTML();
          classSubmissionRpc('unsubmit_classwork', { p_class_id: currentClassId, p_work_id: w.id });
        }

        function saveClassworkGrade(id, studentId){
          const w = currentClasswork();
          if (!w || w.id !== id) return;
          const sub = classworkSubmissionsMap(w)[studentId];
          if (!sub) return;
          const scoreInput = document.getElementById('classwork-score-input-' + studentId);
          const remarkInput = document.getElementById('classwork-remark-input-' + studentId);
          const scoreVal = scoreInput ? scoreInput.value.trim() : '';
          if (scoreVal === '') { openAppAlertModal('Enter a score first.'); return; }
          sub.score = scoreVal;
          sub.remark = remarkInput ? remarkInput.value.trim() : '';
          sub.graded = true;
          document.getElementById('overlay').innerHTML = classworkDetailHTML();
          classSubmissionRpc('grade_classwork', { p_class_id: currentClassId, p_work_id: w.id, p_student_id: studentId, p_score: String(sub.score), p_remark: sub.remark || '' });
        }

        // ---- Quiz classwork submission + remarks ----
        function classworkQuizDetailHTML(w){
          const cls = myClasses.find(c => c.id === currentClassId);
          const isTeacher = cls && cls.role === 'teacher';

          const myQuizSub = myClassworkQuizSubmission(w);
          if (isTeacher) {
            const subs = classworkQuizSubmissionsMap(w);
            const studentIds = Object.keys(subs);
            if (!studentIds.length) {
              return `
                <div class="flex flex-col items-center text-center py-10">
                  <div class="w-20 h-20 flex items-center justify-center mb-4 text-[${NAVY}]">${Icon('edit','w-9 h-9')}</div>
                  <div class="font-bold text-gray-700 mb-1">No submissions yet</div>
                  <div class="text-sm text-gray-400 leading-relaxed">Scores will show up here once a member takes this quiz.</div>
                </div>`;
            }
            return studentIds.map(sid => {
              const sub = subs[sid];
              const name = classworkSubmitterName(cls, sid);
              return `
              <div class="py-2 mb-3">
                <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1">${escapeHtml(name)}</div>
                <div class="text-lg font-bold text-[${NAVY}] font-display">${sub.autoScore}/${sub.total}${w.points ? ' · ' + Math.round((sub.autoScore / sub.total) * w.points) + '/' + w.points : ''}</div>
                <div class="text-xs text-gray-400 mb-3">Submitted ${sub.submittedAt}</div>
                <textarea id="quiz-remark-input-${sid}" placeholder="Add a remark (optional)" rows="2" class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-3">${sub.remark || ''}</textarea>
                <button onclick="saveQuizRemark('${w.id}','${sid}')" class="w-full font-semibold py-2 rounded-2xl" style="color:${NAVY};background:rgba(30,144,255,0.12);">Save remark</button>
              </div>`;
            }).join('');
          }

          if (!myQuizSub) {
            return `
              <div class="space-y-4 mb-5">
                ${w.questions.map((q, qi) => `
                  <div class="py-2">
                    <div class="text-sm font-semibold text-gray-800 mb-3">${qi + 1}. ${escapeHtml(q.text)}</div>
                    <div class="space-y-2">
                      ${q.options.map((opt, oi) => `
                        <label class="flex items-center gap-2.5 text-sm text-gray-700">
                          <input type="radio" name="quiz-take-${qi}" value="${oi}" class="quiz-take-answer flex-shrink-0" data-qindex="${qi}">
                          ${opt}
                        </label>`).join('')}
                    </div>
                  </div>`).join('')}
              </div>
              <button onclick="submitClassworkQuiz('${w.id}')" class="ink-btn w-full text-white font-semibold py-3 rounded-2xl">Submit Quiz</button>
            `;
          }
          const sub = myQuizSub;
          const remarkSection = sub.remark ? `
            <div class="py-2">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Remark / feedback</div>
              <div class="text-sm text-gray-700 leading-relaxed">${sub.remark}</div>
            </div>` : '';
          return `
            <div class="py-2 mb-4 text-center">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1">Your score</div>
              <div class="text-2xl font-bold text-[${NAVY}] font-display">${sub.autoScore}/${sub.total}${w.points ? ' · ' + Math.round((sub.autoScore / sub.total) * w.points) + '/' + w.points : ''}</div>
              <div class="text-xs text-gray-400 mt-1">Submitted ${sub.submittedAt}</div>
            </div>
            <div class="space-y-3 mb-5">
              ${w.questions.map((q, qi) => {
                const yourAnswer = sub.answers[qi];
                const correct = yourAnswer === q.correct;
                return `
                <div class="py-2">
                  <div class="flex items-start gap-2 mb-2">
                    <span class="flex-shrink-0 mt-0.5 ${correct ? 'text-emerald-600' : 'text-red-500'}">${Icon(correct ? 'check' : 'close', 'w-4 h-4')}</span>
                    <div class="text-sm font-semibold text-gray-800">${qi + 1}. ${escapeHtml(q.text)}</div>
                  </div>
                  <div class="text-xs text-gray-500 ml-6">Your answer: ${yourAnswer !== undefined && yourAnswer !== null ? q.options[yourAnswer] : '(no answer)'}</div>
                  ${!correct ? `<div class="text-xs text-emerald-600 ml-6 mt-0.5">Correct answer: ${q.options[q.correct]}</div>` : ''}
                </div>`;
              }).join('')}
            </div>
            ${remarkSection}`;
        }

        function submitClassworkQuiz(id){
          const w = currentClasswork();
          if (!w || w.id !== id) return;
          const uid = myClassworkUserId();
          if (!uid) return;
          const answers = w.questions.map((q, qi) => {
            const checked = document.querySelector(`.quiz-take-answer[data-qindex="${qi}"]:checked`);
            return checked ? parseInt(checked.value, 10) : null;
          });
          if (answers.some(a => a === null)) { openAppAlertModal('Answer every question before submitting.'); return; }
          const autoScore = answers.reduce((sum, a, qi) => sum + (a === w.questions[qi].correct ? 1 : 0), 0);
          const now = new Date();
          const quizSubmittedAt = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          classworkQuizSubmissionsMap(w)[uid] = { answers, total: w.questions.length, autoScore, submittedAt: quizSubmittedAt, remark: '' };
          document.getElementById('overlay').innerHTML = classworkDetailHTML();
          classSubmissionRpc('submit_classwork_quiz', { p_class_id: currentClassId, p_work_id: w.id, p_answers: answers, p_submitted_at: quizSubmittedAt });
        }

        function saveQuizRemark(id, studentId){
          const w = currentClasswork();
          if (!w || w.id !== id) return;
          const sub = classworkQuizSubmissionsMap(w)[studentId];
          if (!sub) return;
          const input = document.getElementById('quiz-remark-input-' + studentId);
          sub.remark = input ? input.value.trim() : '';
          document.getElementById('overlay').innerHTML = classworkDetailHTML();
          classSubmissionRpc('remark_classwork_quiz', { p_class_id: currentClassId, p_work_id: w.id, p_student_id: studentId, p_remark: sub.remark });
        }

        // ---- Poll voting ----
        function classworkPollDetailHTML(w){
          const cls = myClasses.find(c => c.id === currentClassId);
          const isTeacher = cls && cls.role === 'teacher';
          const showResults = isTeacher || w.myVote !== null;
          const totalVotes = w.options.reduce((sum, o) => sum + o.votes, 0);

          if (!showResults) {
            return `
              <div class="mb-5" style="display:flex;flex-direction:column;gap:0.5px;">
                ${w.options.map((o, oi) => `
                  <label class="flex items-center gap-3 py-3 cursor-pointer">
                    <input type="radio" name="poll-vote" value="${oi}" class="poll-vote-input flex-shrink-0">
                    <span class="text-sm text-gray-700">${escapeHtml(o.text)}</span>
                  </label>`).join('')}
              </div>
              <button onclick="submitPollVote('${w.id}')" class="w-full text-white font-semibold py-3 rounded-2xl" style="background:rgba(30,144,255,0.55);">Vote</button>
            `;
          }

          return `
            <div class="space-y-3">
              ${w.options.map((o, oi) => {
                const pct = totalVotes ? Math.round((o.votes / totalVotes) * 100) : 0;
                const isMine = w.myVote === oi;
                return `
                <div class="py-2">
                  <div class="flex items-center justify-between mb-2">
                    <div class="text-sm font-semibold text-gray-800">${escapeHtml(o.text)}${isMine ? ` <span class="text-[10px] font-bold uppercase text-sky-600">· Your vote</span>` : ''}</div>
                    <div class="text-xs text-gray-400 flex-shrink-0">${pct}%</div>
                  </div>
                  <div class="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div class="h-2 rounded-full" style="width:${pct}%;background:rgba(30,144,255,0.55);"></div>
                  </div>
                </div>`;
              }).join('')}
            </div>
            <div class="text-xs text-gray-400 mt-3">${totalVotes} vote${totalVotes === 1 ? '' : 's'}</div>
          `;
        }

        function submitPollVote(id){
          const w = currentClasswork();
          if (!w || w.id !== id) return;
          const checked = document.querySelector('.poll-vote-input:checked');
          if (!checked) { openAppAlertModal('Pick an option before voting.'); return; }
          const oi = parseInt(checked.value, 10);
          w.options[oi].votes++;
          w.myVote = oi;
          document.getElementById('overlay').innerHTML = classworkDetailHTML();
          const cls = myClasses.find(c => c.id === currentClassId);
          if (cls) queueSaveClassRemote(cls);
        }

        // Students who join, get approved or pay go into cls.members straight away,
        // but only show in cls.students (the People tab roster) once the teacher confirms.
        function classRosterList(cls){
          const knownIds = new Set((cls.students || []).map(s => s.id).filter(Boolean));
          const roster = (cls.students || []).map((s, i) => Object.assign({}, s, { _studentIndex: i }));
          (cls.members || []).forEach(id => {
            if (!id || id === cls.teacherId || knownIds.has(id)) return;
            const profile = classStudentProfiles[id];
            roster.push({
              id,
              name: (profile && profile.name) || 'Member',
              bio: (profile && profile.bio) || '',
              email: '',
              enrolled: true,
              _studentIndex: -1,
            });
          });
          return roster;
        }

        // ---- Class People tab (roster + co-teacher invites) ----
        function classPeopleTabHTML(cls){
          try { setTimeout(() => loadClassStudentProfiles(cls), 0); } catch (e) {}
          const coTeachers = cls.coTeachers || [];
          const isTeacher = cls.role === 'teacher';
          const hasReq = !!(isTeacher && cls.joinPolicy === 'approved' && cls.pendingRequests && cls.pendingRequests.length);
          const rosterN = classRosterList(cls).length;
          const tabBtn = (k, label, on) => `<button type="button" data-people-tab="${k}" onclick="classPeopleTab(this,'${k}')" class="filter-pill flex-shrink-0 ${on ? 'on' : ''}">${label}</button>`;
          return `
            <div class="people-tabs-root">
            <div class="pill-bleed flex gap-2 overflow-x-auto no-scrollbar pb-1" style="margin-bottom:12px;">
              ${tabBtn('mods', 'Moderators ' + (1 + (isTeacher ? coTeachers.length : 0)), true)}${tabBtn('members', 'Members ' + rosterN, false)}${hasReq ? tabBtn('reqs', 'Requests ' + cls.pendingRequests.length, false) : ''}
            </div>
            <div data-people-panel="mods">
            ${isTeacher ? `<div class="flex justify-end mb-2"><button onclick="openInviteCoTeacherOverlay()" class="filter-pill nowrap-pill justify-center" style="padding-left:20px;padding-right:20px;">${Icon('personPlus','w-4 h-4')} Invite</button></div>` : ''}
            <div class="border-t border-gray-100 mb-5">
              <div class="flex items-center gap-4 py-4 ${(isTeacher && coTeachers.length) ? 'border-b border-gray-100' : ''}">
                <span class="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${classTeacherAvatarHTML(cls,'w-6 h-6')}</span>
                <div class="min-w-0 flex-1">
                  <div class="font-semibold text-sm text-gray-800 truncate">${classTeacherDisplayName(cls)}</div>
                  ${classBioLineHTML(cls.role === 'teacher' ? profileData.bio : (classTeacherProfiles[cls.teacherId] || {}).bio)}
                </div>
              </div>
              ${isTeacher ? coTeachers.map((t, i) => `
                <div class="flex items-center gap-4 py-4 ${i < coTeachers.length - 1 ? 'border-b border-gray-100' : ''}">
                  <span class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0">${Icon('user','w-6 h-6')}</span>
                  <div class="min-w-0 flex-1">
                    <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(t.email)}</div>
                    <div class="text-xs text-gray-400 mt-0.5">Invite pending</div>
                  </div>
                  <button onclick="cancelCoTeacherInvite('${cls.id}', ${i})" class="text-xs font-semibold text-gray-400 flex-shrink-0">Cancel</button>
                </div>`).join('') : ''}
            </div>
            </div>
            ${hasReq ? `
              <div data-people-panel="reqs" style="display:none;">
              <div class="border-t border-gray-100 mb-5">
                ${cls.pendingRequests.map((r, i) => `
                  <div class="flex items-center gap-4 py-4 ${i < cls.pendingRequests.length - 1 ? 'border-b border-gray-100' : ''}">
                    <span class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${avatarMediaHTML(r.photo, 'user', 'w-6 h-6')}</span>
                    <div class="min-w-0 flex-1">
                      <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(r.name || 'Unnamed')}</div>
                      ${r.username ? `<div class="text-xs text-gray-400 mt-0.5 truncate">@${escapeHtml(r.username)}</div>` : ''}
                    </div>
                    <div class="flex items-center gap-1.5 flex-shrink-0">
                      <button onclick="denyClassJoinRequest('${cls.id}', '${r.userId}')" aria-label="Deny" class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-white" style="border:1.5px solid #d1d5db;color:#6b7280;">${IconBold('close','w-3.5 h-3.5')}</button>
                      <button onclick="approveClassJoinRequest('${cls.id}', '${r.userId}')" aria-label="Approve" class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-white" style="border:1.5px solid ${ROYAL};color:${ROYAL};">${IconBold('check','w-3.5 h-3.5')}</button>
                    </div>
                  </div>`).join('')}
              </div>
              </div>` : ''}
            <div data-people-panel="members" style="display:none;">
            ${(isTeacher && rosterN) ? `<div class="flex justify-end mb-2"><button onclick="openInviteStudentsOverlay()" class="filter-pill nowrap-pill justify-center" style="padding-left:20px;padding-right:20px;">${Icon('personPlus','w-4 h-4')} Invite</button></div>` : ''}
            <div class="border-t border-gray-100">
              ${(() => {
                const roster = classRosterList(cls);
                if (!roster.length) {
                  return isTeacher ? `
                <div class="flex flex-col items-center text-center" style="padding:28px 0 20px;">
                  <div class="text-sm text-gray-400 mb-4">No other members yet. Share the space code or invite people.</div>
                  <button onclick="openInviteStudentsOverlay()" class="filter-pill nowrap-pill justify-center" style="padding-left:28px;padding-right:28px;">${Icon('personPlus','w-4 h-4')} Invite</button>
                </div>` : `
                <div class="flex flex-col items-center text-center" style="padding:28px 0 20px;">
                  <div class="text-sm text-gray-400">No other members yet.</div>
                </div>`;
                }
                return roster.map((s, i) => {
                const canMsg = isTeacher && s.id && !s.pending;
                return `
                <div ${canMsg ? `onclick="openClassMsgFromPeople('${s.id}')" role="button" tabindex="0" style="cursor:pointer;-webkit-tap-highlight-color:rgba(0,0,0,0.05);"` : ''} class="flex items-center gap-4 py-4 ${i < roster.length - 1 ? 'border-b border-gray-100' : ''}">
                  <span class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden">${classStudentAvatarHTML(s,'w-6 h-6')}</span>
                  <div class="min-w-0 flex-1">
                    <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(s.name)}</div>
                    ${classBioLineHTML(s.bio || (s.id && classStudentProfiles[s.id] && classStudentProfiles[s.id].bio))}
                    ${s.pending
                      ? `<div class="text-xs text-gray-400 mt-0.5">Invite pending</div>`
                      : (s.enrolled
                        ? `<div class="text-xs font-semibold mt-0.5" style="color:${NAVY};">${cls.paymentEnabled ? 'Enrolled &middot; paid entrance' : 'Enrolled'}</div>`
                        : `<div class="text-xs text-gray-400 mt-0.5 truncate">${s.email}</div>`)}
                  </div>
                  ${(isTeacher && s.pending) ? `<button onclick="cancelStudentInvite('${cls.id}', ${s._studentIndex})" class="text-xs font-semibold text-gray-400 flex-shrink-0">Cancel</button>` : ''}
                  ${canMsg ? `<span class="flex-shrink-0 text-gray-300">${Icon('comment','w-5 h-5')}</span>` : ''}
                </div>`;}).join('');
              })()}
            </div>
            </div>
            </div>`;
        }
        function classPeopleTab(btn, key){
          const root = btn.closest('.people-tabs-root');
          if (!root) return;
          root.querySelectorAll('[data-people-tab]').forEach(b => b.classList.toggle('on', b === btn));
          root.querySelectorAll('[data-people-panel]').forEach(p => { p.style.display = (p.getAttribute('data-people-panel') === key) ? '' : 'none'; });
        }

        let inviteCoTeacherDraft = '';

        function openInviteCoTeacherOverlay(){
          inviteCoTeacherDraft = '';
          openOverlay('inviteCoTeacher');
        }

        function inviteCoTeacherHTML(){
          const canInvite = inviteCoTeacherDraft.trim().length > 0;
          return `
            <div class="flex-1 flex flex-col min-h-0">
            <div class="flex-1 overflow-y-auto px-5 pb-4">
<div class="-mx-5 cx-hdr-w">${overlayHeader('Invite co-moderator', 'var(--top-safe-pad)', 'backToClassDetailPeople()', null, { right: true, pb: '20px', titleSize: 'text-xl' })}</div>
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Enter email address</label>
              <input type="email" id="coteacher-email-input" value="${escapeHtml(inviteCoTeacherDraft)}" oninput="inviteCoTeacherDraft=this.value; const b=document.getElementById('coteacher-submit-btn'); if(b){const c=inviteCoTeacherDraft.trim().length>0; b.disabled=!c; b.className='font-display w-full font-semibold text-sm py-3 rounded-2xl '+(c?'text-white':'text-gray-400 bg-gray-100'); b.style.background=c?'linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)':''; b.style.boxShadow=c?'0 4px 14px rgba(65,105,225,0.35)':'';}" placeholder="e.g. teacher@example.com" class="w-full bg-gray-100 border-2 border-gray-300 rounded-2xl px-4 py-3 text-sm mb-2">
              <div class="text-xs text-gray-400 leading-relaxed mb-4">They'll be added as a co-moderator for this space once invited.</div>
            </div>
            <div class="flex-shrink-0 px-5" style="padding-top:8px;padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 20px);">
              <button id="coteacher-submit-btn" onclick="submitInviteCoTeacher()" ${canInvite ? '' : 'disabled'} data-why="Enter their email to send the invite." class="font-display w-full font-semibold text-sm py-3 rounded-2xl ${canInvite ? 'text-white' : 'text-gray-400 bg-gray-100'}" style="${canInvite ? `background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);` : ''}">Invite</button>
            </div>
          </div>`;
        }

        function submitInviteCoTeacher(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          const input = document.getElementById('coteacher-email-input');
          const email = (input ? input.value : inviteCoTeacherDraft).trim();
          if (!email) return;
          if (!cls.coTeachers) cls.coTeachers = [];
          if (cls.coTeachers.some(t => t.email.toLowerCase() === email.toLowerCase())) {
            openAppAlertModal(`${email} has already been invited.`);
            return;
          }
          cls.coTeachers.push({ email });
          queueSaveClassRemote(cls);
          backToClassDetailPeople();
        }

        function cancelCoTeacherInvite(classId, index){
          const cls = myClasses.find(c => c.id === classId);
          if (!cls || !cls.coTeachers) return;
          cls.coTeachers.splice(index, 1);
          queueSaveClassRemote(cls);
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
        }

        async function approveClassJoinRequest(classId, studentId){
          const sb = getSupabaseClient();
          if (!sb) return;
          const { error } = await sb.rpc('approve_class_join_request', { p_class_id: classId, p_student_id: studentId });
          if (error) { openAppAlertModal("Couldn't approve that request. Please try again."); return; }
          const cls = myClasses.find(c => c.id === classId);
          if (cls) {
            const req = (cls.pendingRequests || []).find(r => r.userId === studentId);
            cls.pendingRequests = (cls.pendingRequests || []).filter(r => r.userId !== studentId);
            if (req) cls.students.push({ id: studentId, name: req.name || '', email: '' });
            if (!cls.members.includes(studentId)) cls.members.push(studentId);
          }
          // Tell the student right now, so their Spaces list updates without reopening the app
          try {
            if (typeof notifyUserRemote === 'function') {
              notifyUserRemote(studentId, {
                type: 'class_join_approved',
                title: (cls && cls.name) || 'Your request was approved',
                message: `You're in! Your request to join ${(cls && cls.name) || 'the space'} was approved.`,
                metadata: { classId },
              });
            }
          } catch (e) {}
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
        }

        // Moderator takes a member out of the space. Tries the remove_class_member function first,
        // then falls back to updating the members list directly (the owner of the space may do that)
        async function removeClassMember(classId, studentId){
          const cls = myClasses.find(c => c.id === classId);
          if (!cls || cls.role !== 'teacher' || !studentId || studentId === cls.teacherId) return;
          const sb = getSupabaseClient();
          if (!sb) { openAppAlertModal("You're offline. Please try again when you're connected."); return; }
          const nextMembers = (cls.members || []).filter(id => id !== studentId);
          let ok = false;
          try {
            const { error } = await sb.rpc('remove_class_member', { p_class_id: classId, p_student_id: studentId });
            ok = !error;
          } catch (e) {}
          if (!ok) {
            try {
              const { data, error } = await sb.from(CLASSES_TABLE).update({ members: nextMembers }).eq('id', classId).select('id');
              ok = !error && Array.isArray(data) && data.length > 0;
            } catch (e) {}
          }
          if (!ok) { openAppAlertModal("Couldn't remove that member. Please try again."); return; }
          cls.members = nextMembers;
          cls.students = (cls.students || []).filter(st => st.id !== studentId);
          try { queueSaveClassRemote(cls); } catch (e) {}
          try {
            if (typeof notifyUserRemote === 'function') {
              notifyUserRemote(studentId, {
                type: 'class_member_removed',
                title: cls.name || 'Removed from a space',
                message: `You were removed from ${cls.name || 'the space'} by a moderator.`,
                metadata: { classId },
              });
            }
          } catch (e) {}
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
        }

        async function denyClassJoinRequest(classId, studentId){
          const sb = getSupabaseClient();
          if (!sb) return;
          const { error } = await sb.rpc('deny_class_join_request', { p_class_id: classId, p_student_id: studentId });
          if (error) { openAppAlertModal("Couldn't update that request. Please try again."); return; }
          const cls = myClasses.find(c => c.id === classId);
          if (cls) cls.pendingRequests = (cls.pendingRequests || []).filter(r => r.userId !== studentId);
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
        }

        // ---- Edit class (teacher): name, section, subject, description, photo ----
        let editClassDraft = null;
        function openEditClass(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls || cls.role !== 'teacher') return;
          editClassDraft = { id: cls.id, name: cls.name || '', section: cls.section || '', subject: cls.subject || '', description: cls.description || '' };
          openOverlay('editClass');
        }
        function editClassHTML(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls || cls.role !== 'teacher') { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          if (!editClassDraft || editClassDraft.id !== cls.id) editClassDraft = { id: cls.id, name: cls.name || '', section: cls.section || '', subject: cls.subject || '', description: cls.description || '' };
          const d = editClassDraft;
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Edit space', '20px', "openOverlay('classDetail')", null, { right: true, titleSize: 'text-xl' })}
            <div class="px-5" style="padding-top:20px;padding-bottom:40px;">
              <div class="flex flex-col items-center mb-6">
                <button onclick="triggerClassPhotoUpload('editClass')" class="relative w-24 h-24 rounded-3xl overflow-hidden mb-2" style="${cls.photo ? `background-image:url('${cls.photo}');background-size:cover;background-position:center;` : classCardBackgroundStyle(cls)}">
                  ${cls.photo ? '' : `<div class="w-full h-full flex items-center justify-center text-white">${Icon('bookOutline','w-9 h-9')}</div>`}
                  <div class="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white shadow flex items-center justify-center text-[${NAVY}]" style="margin:4px;">${Icon('camera','w-4 h-4')}</div>
                </button>
                <button onclick="triggerClassPhotoUpload('editClass')" class="text-sm font-semibold" style="color:${NAVY};">Change space photo</button>
              </div>
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Space Name (required)</label>
              <input type="text" id="edit-class-name" value="${escapeHtml(d.name)}" oninput="editClassDraft.name=this.value" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-4">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Section</label>
              <input type="text" id="edit-class-section" value="${escapeHtml(d.section)}" oninput="editClassDraft.section=this.value" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-4">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Subject</label>
              <input type="text" id="edit-class-subject" value="${escapeHtml(d.subject)}" oninput="editClassDraft.subject=this.value" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-4">
              <label class="text-xs font-semibold text-gray-500 mb-1 block">Description</label>
              <textarea id="edit-class-description" rows="4" oninput="editClassDraft.description=this.value" placeholder="What's this space about?" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-5 resize-none">${escapeHtml(d.description)}</textarea>
              <button id="edit-class-save-btn" onclick="saveEditedClass()" class="w-full font-semibold text-sm py-3 rounded-2xl text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">Save changes</button>
            </div>
            </div>`;
        }
        async function saveEditedClass(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const d = editClassDraft;
          if (!cls || !d) return;
          const name = (d.name || '').trim();
          if (!name) { openAppAlertModal('Enter a space name'); return; }
          const btn = document.getElementById('edit-class-save-btn');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.7'; btn.textContent = 'Saving...'; }
          cls.name = name;
          cls.section = (d.section || '').trim();
          cls.subject = (d.subject || '').trim();
          cls.description = (d.description || '').trim();
          if (classSaveTimers[cls.id]) { clearTimeout(classSaveTimers[cls.id]); delete classSaveTimers[cls.id]; }
          const sb = getSupabaseClient();
          let failed = false;
          if (sb) {
            const { id, code, teacherId, role, ...data } = cls;
            try {
              const { error } = await sb.from(CLASSES_TABLE).update({ data, updated_at: new Date().toISOString() }).eq('id', cls.id);
              if (error) failed = true;
            } catch (e) { failed = true; }
          }
          if (failed) {
            if (btn) { btn.disabled = false; btn.style.opacity = ''; btn.textContent = 'Save changes'; }
            openAppAlertModal("Couldn't save your changes -- check your connection and try again.");
            return;
          }
          editClassDraft = null;
          openOverlay('classDetail');
        }

        // ---- Class settings (name/photo/notifications/invite link) ----
        function classSettingsHTML(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) { setTimeout(closeOverlay, 0); return '<div class="flex-1"></div>'; }
          return `
            <div class="flex-shrink-0 w-full" style="padding-top:var(--top-safe-pad);">
              <div class="max-w-2xl mx-auto px-5 pb-3 flex items-center gap-4 text-[${NAVY}]">
                <button onclick="openOverlay('classDetail')">${IconBold('back','w-5 h-5')}</button>
                <div class="font-semibold text-lg font-display">Space settings</div>
              </div>
            </div>
            <div class="flex-1 overflow-y-auto px-5 pb-8 ss-page">
              <div class="flex flex-col items-center mb-6">
                <button onclick="triggerClassPhotoUpload()" class="ss-photo relative w-24 h-24 rounded-3xl mb-3" style="${cls.photo ? `background-image:url('${cls.photo}');background-size:cover;background-position:center;` : ''}" aria-label="Change space photo">
                  ${cls.photo ? '' : `<span class="ss-photo-ico w-full h-full flex items-center justify-center"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></svg></span>`}
                  <span class="ss-badge absolute flex items-center justify-center" style="right:-6px;bottom:-6px;width:32px;height:32px;border-radius:9999px;background:${ROYAL};color:#fff;border:2px solid #fff;">${Icon('camera','w-4 h-4')}</span>
                </button>
                <button onclick="triggerClassPhotoUpload()" class="text-sm font-semibold" style="color:${NAVY};">Change space photo</button>
              </div>

              <div class="ss-field">
                <label class="ss-lbl">Space name</label>
                <input type="text" id="class-settings-name-input" value="${escapeHtml(cls.name)}" oninput="updateClassName(this.value)" class="ss-input w-full">
              </div>
              <div class="ss-field">
                <label class="ss-lbl">Section</label>
                <input type="text" id="class-settings-section-input" value="${escapeHtml(cls.section || '')}" oninput="updateClassSection(this.value)" class="ss-input w-full">
              </div>

              <div class="cp-k" style="margin-top:22px;">Notifications</div>
              <div class="flat-list cp-list mb-4">
                ${cpToggleRow('bell','Space notifications', !!cls.notificationsEnabled, "toggleClassNotifications()")}
              </div>

              ${cls.code ? `<div class="cp-k">Space code</div>
              <div class="flex items-center justify-between ss-code mb-4">
                <div class="text-lg font-bold tracking-widest" style="color:${NAVY};">${cls.code}</div>
                <button onclick="copyClassCode('${cls.code}',this)" class="font-semibold text-sm" style="color:${NAVY};">Copy code</button>
              </div>` : ''}

              <div class="flat-list cp-list cp-danger">
                ${cls.role === 'teacher'
                  ? cpRow('trash','Delete space','', 'confirmDeleteCurrentClass()', true)
                  : cpRow('logout','Leave space','', 'confirmLeaveCurrentClass()', true)}
              </div>
            </div>`;
        }

        let classPhotoUploadReturnTo = 'classSettings';
        function triggerClassPhotoUpload(returnTo){
          classPhotoUploadReturnTo = returnTo || 'classSettings';
          const input = document.getElementById('class-photo-input');
          if (input) input.click();
        }

        function handleClassPhotoSelected(e){
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          const reader = new FileReader();
          reader.onload = function(ev){
            cls.photo = ev.target.result;
            queueSaveClassRemote(cls);
            openOverlay(classPhotoUploadReturnTo);
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }

        function updateClassName(value){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (cls) { cls.name = value; queueSaveClassRemote(cls); }
        }

        function updateClassSection(value){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (cls) { cls.section = value; queueSaveClassRemote(cls); }
        }

        function toggleClassNotifications(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls) return;
          cls.notificationsEnabled = !cls.notificationsEnabled;
          queueSaveClassRemote(cls);
          openOverlay('classSettings');
        }

        // ---- Inviting students to class ----
        function backToClassDetailPeople(){
          classDetailTab = 'people';
          openOverlay('classDetail');
        }

        function openInviteStudentsOverlay(){
          inviteEmailsDraft = '';
          inviteUserSelected = new Map();
          inviteUserResults = [];
          openOverlay('inviteStudents');
        }

        function inviteStudentsHTML(){
          const cls = myClasses.find(c => c.id === currentClassId);
          const canInvite = inviteUserSelected.size > 0;
          return `
            <div class="flex-1 flex flex-col min-h-0">
            <div class="flex-1 overflow-y-auto px-5 pb-4">
<div class="-mx-5 cx-hdr-w">${overlayHeader('Invite members', 'var(--top-safe-pad)', 'backToClassDetailPeople()', null, { right: true, pb: '20px', titleSize: 'text-xl' })}</div>
              ${cls && cls.code ? `<div class="flex items-center justify-between rounded-2xl bg-gray-50 px-4 py-4 mb-3">
                <div class="min-w-0 text-gray-700">
                  <div class="font-semibold">Space code</div>
                  <div class="text-lg font-bold tracking-widest text-[${NAVY}]">${cls.code}</div>
                </div>
                <button onclick="copyClassCode('${cls.code}',this)" class="font-semibold text-sm flex-shrink-0" style="color:${NAVY};">Copy code</button>
              </div>
              <div class="flex items-center justify-between rounded-2xl bg-gray-50 px-4 py-4 mb-6">
                <div class="flex items-center gap-2 min-w-0 text-gray-700">
                  ${Icon('link','w-5 h-5 flex-shrink-0')}
                  <span class="font-semibold truncate">Space invite</span>
                </div>
                <div class="flex items-center gap-4 flex-shrink-0">
                  <button onclick="shareClassInviteLink()" class="font-semibold text-sm" style="color:${NAVY};">Share</button>
                  <button onclick="copyClassInviteLink(this)" class="font-semibold text-sm" style="color:${NAVY};">Copy link</button>
                </div>
              </div>` : ''}
              <input type="text" id="invite-user-input" autocomplete="off" autocapitalize="none" oninput="searchInviteUsers(this.value)" placeholder="Search by username, e.g. @kojo" class="w-full bg-gray-100 border-2 border-gray-300 rounded-2xl px-4 py-3 text-sm mb-3">
              <div id="invite-user-selected" class="flex flex-wrap gap-2 mb-2">${inviteSelectedChipsHTML()}</div>
              <div id="invite-user-results">${inviteResultsHTML('')}</div>
              <div class="text-xs text-gray-400 leading-relaxed mt-3">${cls && cls.code ? 'Type a username and tap the person to select them, or just share the space code above so members can join themselves.' : 'Type a username and tap the person to select them.'}</div>
            </div>
            <div class="flex-shrink-0 px-5" style="padding-top:8px;padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 20px);">
              <button id="invite-submit-btn" onclick="submitInviteStudents()" ${canInvite ? '' : 'disabled'} data-why="Pick at least one person to invite." class="font-display w-full font-semibold text-sm py-3 rounded-2xl ${canInvite ? 'text-white' : 'text-gray-400 bg-gray-100'}" style="${canInvite ? `background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);` : ''}">Invite</button>
            </div>
          </div>`;
        }

        function classInviteLink(){
          const cls = myClasses.find(c => c.id === currentClassId);
          return window.location.origin + window.location.pathname + '?joinClass=' + encodeURIComponent(cls ? cls.code : '');
        }

        function copyClassInviteLink(btn){
          const link = classInviteLink();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => { if (btn) stitchCopied(btn); else openAppAlertModal('Invite link copied!'); });
          } else {
            openAppAlertModal('Invite link: ' + link);
          }
        }

        function shareClassInviteLink(){
          const link = classInviteLink();
          if (navigator.share) {
            navigator.share({ title: 'Join my space', text: 'Join my space on Stittch', url: link }).catch(() => {});
          } else {
            openAppAlertModal('Invite link: ' + link);
          }
        }

        // ---- Shared class link (?joinClass=CODE): opens Join a Space with the code filled in ----
        function checkPendingClassLink(){
          let code = null;
          try { code = new URLSearchParams(window.location.search || '').get('joinClass'); } catch (e) {}
          if (!code) return;
          history.replaceState(null, '', window.location.pathname);
          openClassJoinWithCode(code);
        }
        function openClassJoinWithCode(code){
          const clean = String(code || '').trim().toUpperCase().slice(0, 24);
          if (!clean) return;
          if (typeof openJoinClassroom === 'function') openJoinClassroom();
          let tries = 0;
          const t = setInterval(() => {
            tries++;
            const el = document.getElementById('join-code-input');
            if (el) { el.value = clean; clearInterval(t); try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {} }
            else if (tries > 20) clearInterval(t);
          }, 150);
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

        async function recordClassInviteRemote(classId, email){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const id = 'cinv' + Date.now() + Math.random().toString(36).slice(2, 6);
            await sb.from('class_invites').insert({ id, class_id: classId, email: email.toLowerCase() });
          } catch (e) {  }
        }

        function inviteSelectedChipsHTML(){
          return Array.from(inviteUserSelected.values()).map(p => `<button onclick="toggleInviteUser('${p.user_id}')" class="flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold" style="background:rgba(10,37,64,0.08);color:${NAVY};">@${escapeHtml(p.username || '')} <span style="font-size:14px;line-height:1;">&times;</span></button>`).join('');
        }

        function inviteResultsHTML(q){
          if (!q) return '';
          if (!inviteUserResults.length) return '<div class="text-sm text-gray-400 py-3">No one found with that username.</div>';
          return inviteUserResults.map(p => {
            const sel = inviteUserSelected.has(p.user_id);
            return `<button onclick="toggleInviteUser('${p.user_id}')" class="w-full flex items-center gap-3 py-3 text-left border-b border-gray-100">
              <span class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0 overflow-hidden" style="${sel ? `box-shadow:0 0 0 2.5px ${ROYAL};` : ''}">${avatarMediaHTML(p.photo || null, 'user', 'w-6 h-6')}</span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-sm text-gray-800 truncate">${escapeHtml(p.name || p.username || 'Unnamed')}</span>
                <span class="block text-xs text-gray-400 truncate">@${escapeHtml(p.username || '')}</span>
              </span>
              <span class="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center" style="${sel ? `background:${ROYAL};color:#fff;` : 'border:2px solid #d1d5db;'}">${sel ? IconBold('check','w-3.5 h-3.5') : ''}</span>
            </button>`;
          }).join('');
        }

        function refreshInviteUserUI(){
          const q = (document.getElementById('invite-user-input') || {}).value || '';
          const chips = document.getElementById('invite-user-selected');
          if (chips) chips.innerHTML = inviteSelectedChipsHTML();
          const res = document.getElementById('invite-user-results');
          if (res) res.innerHTML = inviteResultsHTML(q.trim().replace(/^@/, ''));
          const b = document.getElementById('invite-submit-btn');
          if (b) {
            const c = inviteUserSelected.size > 0;
            b.disabled = !c;
            b.className = 'font-display w-full font-semibold text-sm py-3 rounded-2xl ' + (c ? 'text-white' : 'text-gray-400 bg-gray-100');
            b.style.background = c ? `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` : '';
            b.style.boxShadow = c ? '0 4px 14px rgba(65,105,225,0.35)' : '';
          }
        }

        function searchInviteUsers(value){
          const q = String(value || '').trim().replace(/^@/, '');
          if (inviteUserTimer) clearTimeout(inviteUserTimer);
          if (!q) { inviteUserResults = []; refreshInviteUserUI(); return; }
          inviteUserTimer = setTimeout(async () => {
            const sb = getSupabaseClient();
            let rows = [];
            try {
              if (sb) {
                const safe = q.replace(/[\\%_]/g, ch => '\\' + ch);
                const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,name,username,photo').ilike('username', safe + '%').limit(8);
                rows = data || [];
              }
            } catch (e) {}
            const cls = myClasses.find(c => c.id === currentClassId);
            const myId = (typeof currentUserId !== 'undefined') ? currentUserId : null;
            inviteUserResults = rows.filter(p => p.user_id !== myId && !(cls && ((cls.members || []).includes(p.user_id) || (cls.students || []).some(st => st.id === p.user_id))));
            // Ignore stale responses if the box changed while we were searching
            const cur = ((document.getElementById('invite-user-input') || {}).value || '').trim().replace(/^@/, '');
            if (cur !== q) return;
            refreshInviteUserUI();
          }, 250);
        }

        function toggleInviteUser(userId){
          if (inviteUserSelected.has(userId)) inviteUserSelected.delete(userId);
          else {
            const p = inviteUserResults.find(r => r.user_id === userId);
            if (p) inviteUserSelected.set(userId, p);
          }
          refreshInviteUserUI();
        }

        async function submitInviteStudents(){
          const cls = myClasses.find(c => c.id === currentClassId);
          if (!cls || !inviteUserSelected.size) return;
          inviteUserSelected.forEach(p => {
            if ((cls.members || []).includes(p.user_id) || cls.students.some(st => st.id === p.user_id)) return;
            cls.students.push({ id: p.user_id, name: p.name || p.username || '', username: p.username || '', email: '', pending: true, inApp: true });
          });
          inviteUserSelected = new Map();
          queueSaveClassRemote(cls);
          backToClassDetailPeople();
        }

        function cancelStudentInvite(classId, index){
          const cls = myClasses.find(c => c.id === classId);
          if (!cls || !cls.students) return;
          const removed = cls.students[index];
          cls.students.splice(index, 1);
          queueSaveClassRemote(cls);
          if (removed && removed.email && !cls.isCourse) {
            const sb = getSupabaseClient();
            if (sb) {
              const likeSafeEmail = removed.email.replace(/[\\%_]/g, ch => '\\' + ch);
              sb.from('class_invites').delete().eq('class_id', classId).ilike('email', likeSafeEmail).then(() => {}, () => {});
            }
          }
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = classDetailHTML();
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
          wrap.style.cssText = 'position:fixed;inset:0;z-index:5000;display:flex;align-items:flex-end;justify-content:center;background:rgba(15,23,42,0.45);';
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
            return `<button type="button" onclick="plannerPickDay('${d}')" class="planner-chip${d === day ? ' on' : ''}" style="flex-shrink:0;">${d.slice(0,3)}${n ? ` <span style="opacity:.7;">· ${n}</span>` : ''}</button>`;
          }).join('');
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Timetable', '20px', null, null, {})}
            <div class="px-5" style="padding-bottom:110px;">
              ${plannerSwitchHTML('timetable')}
              <div class="pill-bleed no-scrollbar" style="display:flex;gap:8px;overflow-x:auto;padding-top:10px;padding-bottom:6px;">${pills}</div>
              <div class="k stg-k" style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#9ca3af;text-transform:uppercase;margin:16px 4px 10px;">${day}${day === today ? ' · Today' : ''}</div>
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
                      <div class="stg-sub truncate" style="font-size:12px;margin-top:2px;">${c.room ? escapeHtml(c.room) + ' · ' : ''}${plannerDurationText(c.start, c.end) || ''}</div>
                    </div>
                    <button onclick="addClassToCalendar('${c.id}')" aria-label="Add to calendar" class="stg-ico flex-shrink-0">${Icon('calendar','w-4 h-4')}</button>
                    <button onclick="deleteClassEntry('${c.id}')" aria-label="Delete" class="stg-ico flex-shrink-0">${Icon('trash','w-4 h-4')}</button>
                  </div>`).join('')}
            </div>
            </div>
            <div class="flex-shrink-0 px-4 pt-3 border-t" style="padding-bottom:max(16px, env(safe-area-inset-bottom, 0px));">
              <button onclick="openAddClassSheet()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">+ Add a class</button>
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
            <button type="button" onclick="submitClassSchedule()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="margin-top:20px;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">Save class</button>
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

        function getNextUpcomingClass(){
          if (!classSchedule.length) return null;
          const now = new Date();
          let best = null;
          classSchedule.forEach(c => {
            const dayIdx = WEEKDAYS.indexOf(c.day);
            const [h,m] = c.start.split(':').map(Number);
            let diffDays = (dayIdx - now.getDay() + 7) % 7;
            const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, h, m, 0, 0);
            if (candidate < now) candidate.setDate(candidate.getDate() + 7);
            if (!best || candidate < best.when) best = { ...c, when: candidate };
          });
          if (!best) return null;
          const diffDays = Math.round((new Date(best.when.getFullYear(), best.when.getMonth(), best.when.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
          const dayLabel = diffDays === 0 ? 'today' : diffDays === 1 ? 'tomorrow' : best.day;
          return { ...best, dayLabel };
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
              <button onclick="openNewReminderSheet()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">+ New reminder</button>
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
            <button type="button" onclick="submitReminder()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="margin-top:20px;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:0 4px 14px rgba(65,105,225,0.35);">Save reminder</button>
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
          if (typeof shortToast === 'function') { title = shortToast(title, 36); body = shortToast(body, 60); }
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
            </div>`;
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
                fireStudyNotification('Upcoming session', c.subject + ' starts at ' + formatTime12(c.start) + (c.room ? ' · ' + c.room : ''));
              }
            }
            const nowKey = 'cls-now-' + c.id + '-' + dateTag;
            if (diffMin <= 0 && diffMin > -1.5 && !notifiedKeys.has(nowKey)) {
              notifiedKeys.add(nowKey);
              fireStudyNotification('Session starting now', c.subject + ' is starting now' + (c.room ? ' · ' + c.room : ''));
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
          myClasses.forEach(cls => {
            (cls.lectures || []).forEach(l => {
              if (l.status !== 'scheduled' || !l.date || !l.time) return;
              const [y, mo, da] = l.date.split('-').map(Number);
              const [h, m] = l.time.split(':').map(Number);
              const lecTime = new Date(y, mo - 1, da, h, m, 0, 0);
              const diffMin = (lecTime - now) / 60000;
              const key = 'lec-' + l.id;
              if (diffMin <= 10 && diffMin > 8.5 && !notifiedKeys.has(key)) {
                notifiedKeys.add(key);
                fireStudyNotification('Upcoming session', l.title + ' starts at ' + formatTime12(l.time) + ' · ' + cls.name);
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
