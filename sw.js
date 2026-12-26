// Only offline.html is cached
const OFFLINE_CACHE = 'stitch-offline-v946';
const OFFLINE_URL = '/offline.html';

// Runtime cache for user-uploaded media (profile photos, post/glimpse images & videos,
// resumes, etc)
const MEDIA_CACHE = 'stitch-media-v1';
const MEDIA_CACHE_MAX_ENTRIES = 1000;


// The app's own scripts and styles (the ones named with ?v=) and the last good copy of the page, kept on the phone so
// opening the app does not wait for the network.
const APP_CACHE = 'stitch-app-v2';
const PAGE_WAIT = 2500;   // on a slow connection, open the saved page after this long

async function appFile(event){
  const req = event.request, cache = await caches.open(APP_CACHE);
  const hit = await cache.match(req.url);
  if (hit) {
    // Freshly deployed files are checked again in the background for two days, in case a file was uploaded after the page
    // that names it. A changed file is used the next time the app opens.
    const age = Date.now() - Date.parse(hit.headers.get('date') || 0);
    if (!(age > 172800000)) event.waitUntil((async () => {
      await new Promise((r) => setTimeout(r, 8000));
      try {
        const res = await fetch(req.url, { cache: 'no-cache' });
        if (res.ok && res.headers.get('etag') !== hit.headers.get('etag')) await cache.put(req.url, res);
      } catch (e) {}
    })());
    return hit;
  }
  const res = await fetch(req);
  if (res.ok && res.type === 'basic') {
    const copy = res.clone(), path = new URL(req.url).pathname;
    event.waitUntil((async () => {
      try {
        const old = (await cache.keys()).filter((k) => new URL(k.url).pathname === path && k.url !== req.url);
        await cache.put(req.url, copy);
        await Promise.all(old.map((k) => cache.delete(k)));
      } catch (e) {}
    })());
  }
  return res;
}

async function appPage(event){
  const cache = await caches.open(APP_CACHE);
  const live = fetch(event.request, { cache: 'no-store' }).then((res) => {
    if (res.ok && !res.redirected && res.type === 'basic') {
      const copy = res.clone();
      // Save the app only. The landing page has the same address, and must never be opened in place of the app.
      event.waitUntil(copy.text().then((t) => t.includes('id="app-splash"') && cache.put('/', new Response(t, { headers: copy.headers }))).catch(() => {}));
    }
    return res;
  });
  const saved = await cache.match('/');
  if (!saved) return live;
  event.waitUntil(live.catch(() => {}));
  return Promise.race([live, new Promise((r) => setTimeout(() => r(saved), PAGE_WAIT))]);
}

self.addEventListener('install', (event) => {
  // Keep a copy of the offline page so it can be shown when the network is down.
  event.waitUntil(
    caches.open(OFFLINE_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((n) => n !== OFFLINE_CACHE && n !== MEDIA_CACHE && n !== APP_CACHE && n !== 'stitch-prefs')
          .map((n) => caches.delete(n))
      )
    ).then(() => self.clients.claim())
  );
});

function isMediaRequest(request){
  if (request.method !== 'GET') return false;
  // Videos/audio aren't handled here. Browsers ask for them in byte ranges (206) and the Cache API
  // can't store or answer those, which left feed videos stuck on the picture. Let them stream.
  if (request.destination === 'video' || request.destination === 'audio') return false;
  if (request.headers && request.headers.has('range')) return false;
  if (request.destination === 'image') return true;
  try {
    const url = new URL(request.url);
    // Supabase Storage public object URLs, wherever the project is hosted.
    // A CV keeps the same address when it is replaced, so a saved copy would show the old one
    if (url.pathname.includes('/resume-files/')) return false;
    return url.pathname.includes('/storage/v1/object/');
  } catch (e) {
    return false;
  }
}

async function trimMediaCache(){
  const cache = await caches.open(MEDIA_CACHE);
  const keys = await cache.keys();
  const excess = keys.length - MEDIA_CACHE_MAX_ENTRIES;
  if (excess > 0) {
    // Oldest entries were added first; caches.keys() preserves insertion order.
    await Promise.all(keys.slice(0, excess).map((k) => cache.delete(k)));
  }
}

// A signed storage link carries a new token every time; cache it under the link without the token
// so a picture already downloaded is found again next time the app opens.
function mediaCacheKey(req){
  try {
    const u = new URL(req.url);
    if (u.pathname.includes('/storage/v1/object/sign/')) { u.search = ''; return new Request(u.toString()); }
  } catch (e) {}
  return req;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Page navigations: always load live
  if (req.mode === 'navigate') {
    event.respondWith(
      (new URL(req.url).pathname === '/' ? appPage(event) : fetch(req, { cache: 'no-store' })).catch(async () => {
        // A weak signal often drops the first try. Try once more before saying there is no internet.
        if (self.navigator.onLine !== false) {
          await new Promise((r) => setTimeout(r, 600));
          try {
            const again = await fetch(req.url, { cache: 'no-store', credentials: 'same-origin' });
            if (!again.redirected) return again;
          } catch (e) {}
        }
        try {
          const cache = await caches.open(OFFLINE_CACHE);
          const offline = await cache.match(OFFLINE_URL);
          if (offline) return offline;
        } catch (e) {}
        return Response.error();
      })
    );
    return;
  }

  // The app's own versioned scripts and styles
  if (req.method === 'GET') {
    const u = new URL(req.url);
    if (u.origin === self.location.origin && /^\/[\w.-]+\.(js|css)$/.test(u.pathname) && u.searchParams.has('v')) {
      event.respondWith(appFile(event));
      return;
    }
  }

  // Media (avatars, post photos/videos, etc): cache-first for instant + offline
  // availability, refreshed from the network in the background when online
  if (isMediaRequest(req)) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const key = mediaCacheKey(req);
        const cached = await cache.match(key);
        const networkFetch = fetch(req.clone ? req.clone() : req)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(key, res.clone());
              trimMediaCache();
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          // Serve the cached copy immediately; let the network update run silently.
          event.waitUntil(networkFetch);
          return cached;
        }
        const fresh = await networkFetch;
        return fresh || new Response('', { status: 504, statusText: 'Offline and not cached yet' });
      })
    );
  }
});

// Profile picture cropped to a circle (transparent corners) so the phone shows it round
async function circleIcon(url){
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return null;
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) return null;
    const bmp = await createImageBitmap(await res.blob());
    const S = 192, c = new OffscreenCanvas(S, S), x = c.getContext('2d');
    x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.closePath(); x.clip();
    const m = Math.min(bmp.width, bmp.height);
    x.drawImage(bmp, (bmp.width - m) / 2, (bmp.height - m) / 2, m, m, 0, 0, S, S);
    const buf = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    return 'data:image/png;base64,' + btoa(bin);
  } catch (e) { return null; }
}

// A fully clear picture (see where it is used)
async function clearIcon(){
  try {
    const c = new OffscreenCanvas(96, 96);
    c.getContext('2d');
    const buf = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    return 'data:image/png;base64,' + btoa(bin);
  } catch (e) { return null; }
}
// Round grey initials picture for people with no profile photo (drawn on the phone, sent as a data: image)
async function initialsIcon(name){
  try {
    const w = (name || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
    if (!w.length || typeof OffscreenCanvas === 'undefined') return null;
    const ini = ((w[0][0] || '') + (w.length > 1 ? (w[w.length - 1][0] || '') : '')).toUpperCase();
    const c = new OffscreenCanvas(192, 192), x = c.getContext('2d');
    x.beginPath(); x.arc(96, 96, 96, 0, Math.PI * 2); x.closePath(); x.clip();
    // Same colours and rule as in the app (avColor in chat.js)
    const key = String(name || '').replace(/\(you\)\s*$/i, '').replace(/^@/, '').trim().toLowerCase(); let h = 7;
    for (let i = 0; i < key.length; i++) h = (h * 33 + key.charCodeAt(i)) >>> 0;
    x.fillStyle = ['#1f5fbf', '#0f766e', '#b4430f', '#4d7c0f', '#7c3aed', '#be185d', '#92600a', '#0e7490'][((h ^ (h >>> 9)) >>> 0) % 8]; x.fillRect(0, 0, 192, 192);
    x.fillStyle = '#ffffff'; x.font = '700 80px Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ini, 96, 100);
    const buf = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    return 'data:image/png;base64,' + btoa(bin);
  } catch (e) { return null; }
}

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (e) {  }

  const title = payload.title || 'Stittch';
  const isCall = payload.data && payload.data.kind === 'call';

  // Honour the Settings switches ("New messages", "Reminders and updates") even when the app is closed.
  // Calls, connection requests and anything not clearly a message or reminder always come through.
  const pd = payload.data || {};
  const pk = String(pd.kind || ''), pt = String(pd.type || ''), ptag = String(payload.tag || '');
  let category = 'always';
  if (pk === 'call' || pk === 'notification' || pt === 'connect_request') category = 'always';
  else if (pk === 'message' || pk === 'classMessage' || pk === 'group_event' || pk === 'collab_add' || pk === 'collab_remove' || /^(msg|class-msg|group-event|collab-)/.test(ptag)) category = 'messages';
  else if (pk === 'lecture' || pk === 'lecture-scheduled' || pt.indexOf('meeting_') === 0 || pt === 'admin_message' || /^(study-reminder|lecture|meeting)/.test(ptag)) category = 'reminders';
  const prefsPromise = (async () => {
    try {
      const cache = await caches.open('stitch-prefs');
      const res = await cache.match('/__notif-prefs.json');
      return res ? await res.json() : null;
    } catch (e) { return null; }
  })();
  const options = {
    body: payload.body || '',
    tag: payload.tag || undefined,
    data: payload.data || {},
    renotify: !!payload.tag,
    requireInteraction: !!isCall,
    silent: false,
    image: (payload.image || (payload.data && payload.data.thumb)) || undefined,
    // The sender's profile picture when there is one (data.avatar), then a post thumbnail, then the logo
    // No large icon when there is no sender picture: the app logo already shows as the notification's app icon, so repeating it on the right looked doubled
    icon: (payload.data && (payload.data.avatar || payload.data.thumb)) || undefined,
    badge: '/assets/badge-96.png?v=7',
    vibrate: isCall ? [400, 200, 400, 200, 400, 200, 400] : [150],
  };

  event.waitUntil((async () => {
    const d = payload.data || {};
    {
      if (d.avatar) {
        const ic = await circleIcon(d.avatar);
        if (ic) options.icon = ic;
      }
      // No generated initials picture (like "TG") on messages and group notifications: with no photo
      // to show, the notification just has the app icon on the left.
      if (!d.avatar && !d.thumb && isCall && d.callerName) {
        const ic = await initialsIcon(d.callerName);
        if (ic) options.icon = ic;
      }
      // Android draws its own letters picture (like "G3") on the right when a notification has no picture.
      // A clear picture stops that, so the notification looks like other apps': just the app icon on the left.
      if (!options.icon && /Android/i.test((self.navigator && self.navigator.userAgent) || '')) {
        const ic = await clearIcon();
        if (ic) options.icon = ic;
      }
    }
    const prefs = await prefsPromise;
    if (category !== 'always' && prefs && prefs[category] === false) {
      // Switched off. Browsers insist every push shows something, so flash a silent one and remove it.
      try {
        await self.registration.showNotification(title, { tag: 'stitch-muted', silent: true, body: '' });
        const shown = await self.registration.getNotifications({ tag: 'stitch-muted' });
        shown.forEach(n => n.close());
      } catch (e) {}
      return;
    }
    await self.registration.showNotification(title, options);
    if (isCall) {
      // If the app is open (even in the background) let it ring properly with the ringtone
      try {
        const cl = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        cl.forEach(c => { try { c.postMessage({ type: 'call-push', data: d }); } catch (e) {} });
      } catch (e) {}
      // Keep the phone ringing: re-alert every few seconds while the call notification is still showing
      for (let i = 0; i < 8; i++) {
        await new Promise(r => setTimeout(r, 4000));
        try {
          const open = await self.registration.getNotifications({ tag: options.tag });
          if (!open.length) break;
          await self.registration.showNotification(title, options);
        } catch (e) { break; }
      }
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const postId = data.postId;
  // Server-sent meeting pushes carry the code as data.code on meeting_admin / meeting_reminder notifications
  const meetingCode = data.meetingCode || ((typeof data.type === 'string' && data.type.indexOf('meeting_') === 0 && data.code) ? data.code : null);
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ('focus' in client) {
          if (postId != null) { try { client.postMessage({ type: 'open-post', postId }); } catch (e) {} }
          if (meetingCode) { try { client.postMessage({ type: 'open-meeting', code: meetingCode }); } catch (e) {} }
          if (data.kind === 'call' && data.convoId) { try { client.postMessage({ type: 'call-push', data, click: true }); } catch (e) {} }
          if (data.convoId && data.kind !== 'call') { try { client.postMessage({ type: 'open-chat', convoId: data.convoId }); } catch (e) {} }
          if (data.type === 'connect_request') { try { client.postMessage({ type: 'open-requests' }); } catch (e) {} }
          if (data.workId) { try { client.postMessage({ type: 'open-collabwork', workId: data.workId, collabId: data.collabId || null }); } catch (e) {} }
          if (data.liveFileId) { try { client.postMessage({ type: 'open-livefile', fileId: data.liveFileId, commentId: data.commentId || null }); } catch (e) {} }
          return client.focus();
        }
      }
      if (self.clients.openWindow && data.workId) return self.clients.openWindow('/?work=' + encodeURIComponent(data.workId));
      if (self.clients.openWindow && data.liveFileId) return self.clients.openWindow('/?livefile=' + encodeURIComponent(data.liveFileId) + (data.commentId ? '&comment=' + encodeURIComponent(data.commentId) : ''));
      if (self.clients.openWindow) return self.clients.openWindow(meetingCode ? '/?meeting=' + encodeURIComponent(meetingCode) : (postId != null ? '/?post=' + encodeURIComponent(postId) : '/'));
      return undefined;
    })
  );
});
